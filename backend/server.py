from fastapi import FastAPI, APIRouter, File, UploadFile, HTTPException, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import base64
import io
from PIL import Image
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
import json
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'justicheck_db')]

# Emergent LLM Key
LLM_API_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: str
    profile_picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Claim(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    bill_image_url: str
    claim_date: Optional[str] = None
    provider_name: Optional[str] = None
    amount: Optional[float] = None
    icd_code: Optional[str] = None
    cpt_code: Optional[str] = None
    compliance_score: float
    status: str  # PASS or FLAGGED
    analysis_text: str
    guidelines_cited: Optional[List[str]] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    claim_id: str
    user_message: str
    bot_response: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatRequest(BaseModel):
    claim_id: str
    message: str

class ChatResponse(BaseModel):
    response: str

# Helper function to parse amount from string
def parse_amount(amount_str) -> float:
    """Parse amount from string, handling currency symbols"""
    if not amount_str:
        return 0.0
    
    # Convert to string if not already
    amount_str = str(amount_str)
    
    # Remove currency symbols and spaces
    import re
    cleaned = re.sub(r'[^\d.,]', '', amount_str)
    
    # Handle different decimal separators
    if ',' in cleaned and '.' in cleaned:
        # Assume comma is thousands separator
        cleaned = cleaned.replace(',', '')
    elif ',' in cleaned:
        # Could be decimal separator in some locales
        if cleaned.count(',') == 1 and len(cleaned.split(',')[1]) <= 2:
            cleaned = cleaned.replace(',', '.')
    
    try:
        return float(cleaned)
    except (ValueError, TypeError):
        return 0.0

# Helper function to process image and extract codes
async def extract_codes_from_bill(image_base64: str) -> dict:
    """Extract ICD-10 and CPT codes from medical bill using Gemini vision"""
    try:
        chat = LlmChat(
            api_key=LLM_API_KEY,
            session_id=f"extraction_{uuid.uuid4()}",
            system_message="You are a medical billing expert. Extract ICD-10 and CPT codes from medical bills."
        ).with_model("gemini", "gemini-2.0-flash")
        
        image_content = ImageContent(image_base64=image_base64)
        user_message = UserMessage(
            text="""Analyze this medical bill image and extract:
1. Patient name (if visible)
2. Provider/facility name
3. Date of service
4. Total amount
5. ICD-10 codes (diagnosis codes)
6. CPT codes (procedure codes)
7. Procedure descriptions

Return the information in JSON format with keys: patient_name, provider_name, service_date, amount, icd_codes (array), cpt_codes (array), procedures (array).
If this is not a medical bill, return: {"is_medical_bill": false, "message": "This appears to be [description]"}
For demo/fake/rough bills, still extract available data and mark: {"is_demo": true}""",
            file_contents=[image_content]
        )
        
        response = await chat.send_message(user_message)
        
        # Parse JSON from response
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            return data
        
        return {"error": "Could not parse response", "raw_response": response}
        
    except Exception as e:
        logging.error(f"Error extracting codes: {str(e)}")
        return {"error": str(e)}

# Helper function to fetch guidelines using Google Search Grounding
async def fetch_guidelines(icd_codes: List[str], cpt_codes: List[str]) -> dict:
    """Fetch DHA/DoH guidelines using Gemini with search grounding"""
    try:
        chat = LlmChat(
            api_key=LLM_API_KEY,
            session_id=f"guidelines_{uuid.uuid4()}",
            system_message="You are a healthcare compliance expert specializing in UAE DHA and DoH regulations."
        ).with_model("gemini", "gemini-2.0-flash")
        
        codes_str = f"ICD-10: {', '.join(icd_codes)}, CPT: {', '.join(cpt_codes)}"
        user_message = UserMessage(
            text=f"""Search for official DHA (Dubai Health Authority) and DoH (Department of Health) UAE guidelines for these medical codes: {codes_str}

Provide:
1. Compliance requirements
2. Medical necessity criteria
3. Any restrictions or limitations
4. Official guideline references with URLs if available

Return as JSON with keys: guidelines (array of guideline objects with fields: source, title, summary, url)"""
        )
        
        response = await chat.send_message(user_message)
        
        # Parse JSON from response
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            return data
        
        return {"guidelines": [], "raw_response": response}
        
    except Exception as e:
        logging.error(f"Error fetching guidelines: {str(e)}")
        return {"error": str(e), "guidelines": []}

# Helper function to calculate compliance score
async def calculate_compliance_score(extracted_data: dict, guidelines: dict) -> dict:
    """Calculate compliance score based on extracted data and guidelines"""
    try:
        chat = LlmChat(
            api_key=LLM_API_KEY,
            session_id=f"scoring_{uuid.uuid4()}",
            system_message="You are a medical billing compliance auditor."
        ).with_model("gemini", "gemini-2.0-flash")
        
        user_message = UserMessage(
            text=f"""Analyze this medical claim for compliance:

Extracted Data: {json.dumps(extracted_data)}
Guidelines: {json.dumps(guidelines)}

Provide:
1. Compliance score (0-10, where 10 is fully compliant)
2. Status (PASS if score >= 7, FLAGGED if score < 7)
3. Analysis text explaining the score
4. Specific issues found (if any)

For demo/fake/incomplete bills: Still provide a score but mention "Minor missing info – accepted for demo."
For non-medical bills: Mark as "Non-medical document – processed for demo."

Return as JSON with keys: score, status, analysis, issues (array)"""
        )
        
        response = await chat.send_message(user_message)
        
        # Parse JSON from response
        json_match = re.search(r'\{[\s\S]*\}', response)
        if json_match:
            data = json.loads(json_match.group())
            return data
        
        return {
            "score": 5.0,
            "status": "FLAGGED",
            "analysis": "Could not complete analysis",
            "issues": ["Analysis error"]
        }
        
    except Exception as e:
        logging.error(f"Error calculating compliance: {str(e)}")
        return {
            "score": 5.0,
            "status": "FLAGGED",
            "analysis": f"Error: {str(e)}",
            "issues": [str(e)]
        }

# Routes
@api_router.get("/")
async def root():
    return {"message": "JustiCheck API v1.0"}

@api_router.post("/upload-claim")
async def upload_claim(
    file: UploadFile = File(...),
    claim_date: Optional[str] = Form(None),
    provider_name: Optional[str] = Form(None)
):
    try:
        # Read and convert image to base64
        contents = await file.read()
        
        # Convert to base64
        image_base64 = base64.b64encode(contents).decode('utf-8')
        
        # Extract codes using AI
        extracted_data = await extract_codes_from_bill(image_base64)
        
        # Check if it's a medical bill
        is_medical = extracted_data.get('is_medical_bill', True)
        is_demo = extracted_data.get('is_demo', False)
        
        # Get ICD and CPT codes
        icd_codes = extracted_data.get('icd_codes', [])
        cpt_codes = extracted_data.get('cpt_codes', [])
        
        # Fetch guidelines
        guidelines_data = await fetch_guidelines(icd_codes, cpt_codes)
        
        # Calculate compliance score
        compliance_data = await calculate_compliance_score(extracted_data, guidelines_data)
        
        # Create claim document
        claim = Claim(
            user_id="default_user",  # In production, use authenticated user
            bill_image_url=f"data:image/jpeg;base64,{image_base64[:100]}...",  # Store truncated for demo
            claim_date=claim_date or extracted_data.get('service_date', ''),
            provider_name=provider_name or extracted_data.get('provider_name', ''),
            amount=parse_amount(extracted_data.get('amount', 0.0)),
            icd_code=', '.join(icd_codes) if icd_codes else '',
            cpt_code=', '.join(cpt_codes) if cpt_codes else '',
            compliance_score=compliance_data.get('score', 5.0),
            status=compliance_data.get('status', 'FLAGGED'),
            analysis_text=compliance_data.get('analysis', ''),
            guidelines_cited=[g.get('title', '') for g in guidelines_data.get('guidelines', [])]
        )
        
        # Save to database
        claim_dict = claim.model_dump()
        claim_dict['created_at'] = claim_dict['created_at'].isoformat()
        await db.claims.insert_one(claim_dict)
        
        return {
            "success": True,
            "claim_id": claim.id,
            "extracted_data": extracted_data,
            "compliance_score": compliance_data.get('score'),
            "status": compliance_data.get('status'),
            "is_medical": is_medical,
            "is_demo": is_demo
        }
        
    except Exception as e:
        logging.error(f"Upload error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/claims", response_model=List[Claim])
async def get_claims():
    claims = await db.claims.find({}, {"_id": 0}).to_list(1000)
    for claim in claims:
        if isinstance(claim['created_at'], str):
            claim['created_at'] = datetime.fromisoformat(claim['created_at'])
    return claims

@api_router.get("/claims/{claim_id}")
async def get_claim(claim_id: str):
    claim = await db.claims.find_one({"id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(claim['created_at'], str):
        claim['created_at'] = datetime.fromisoformat(claim['created_at'])
    return claim

@api_router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        # Get claim details for context
        claim = await db.claims.find_one({"id": request.claim_id}, {"_id": 0})
        if not claim:
            raise HTTPException(status_code=404, detail="Claim not found")
        
        # Create contextual chat
        chat_instance = LlmChat(
            api_key=LLM_API_KEY,
            session_id=f"chat_{request.claim_id}",
            system_message=f"""You are JustiCheck AI assistant. Help users understand their medical bill compliance results.
            
Claim Context:
- Provider: {claim.get('provider_name', 'N/A')}
- Amount: {claim.get('amount', 'N/A')}
- Codes: ICD-10: {claim.get('icd_code', 'N/A')}, CPT: {claim.get('cpt_code', 'N/A')}
- Score: {claim.get('compliance_score', 'N/A')}/10
- Status: {claim.get('status', 'N/A')}
- Analysis: {claim.get('analysis_text', 'N/A')}

Provide concise, helpful responses. Keep answers brief (2-3 sentences max)."""
        ).with_model("gemini", "gemini-2.0-flash")
        
        user_message = UserMessage(text=request.message)
        response = await chat_instance.send_message(user_message)
        
        # Save chat history
        chat_msg = ChatMessage(
            claim_id=request.claim_id,
            user_message=request.message,
            bot_response=response
        )
        chat_dict = chat_msg.model_dump()
        chat_dict['timestamp'] = chat_dict['timestamp'].isoformat()
        await db.chat_history.insert_one(chat_dict)
        
        return ChatResponse(response=response)
        
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/stats")
async def get_stats():
    """Get dashboard statistics"""
    total_claims = await db.claims.count_documents({})
    passed = await db.claims.count_documents({"status": "PASS"})
    flagged = await db.claims.count_documents({"status": "FLAGGED"})
    
    # Calculate total savings (example: 10% of flagged amounts)
    flagged_claims = await db.claims.find({"status": "FLAGGED"}).to_list(1000)
    total_savings = sum(c.get('amount', 0) * 0.1 for c in flagged_claims)
    
    return {
        "total_claims": total_claims,
        "passed": passed,
        "flagged": flagged,
        "total_savings": round(total_savings, 2),
        "success_rate": round((passed / total_claims * 100) if total_claims > 0 else 0, 1)
    }

@api_router.get("/download-report/{claim_id}")
async def download_report(claim_id: str):
    """Generate PDF report for a claim"""
    claim = await db.claims.find_one({"id": claim_id}, {"_id": 0})
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    
    # Generate PDF (simplified)
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    story = []
    
    # Title
    title_style = ParagraphStyle('Title', parent=styles['Heading1'], textColor=colors.HexColor('#4DB8AC'))
    story.append(Paragraph("JustiCheck Compliance Report", title_style))
    story.append(Spacer(1, 0.3*inch))
    
    # Claim details
    story.append(Paragraph(f"<b>Provider:</b> {claim.get('provider_name', 'N/A')}", styles['Normal']))
    story.append(Paragraph(f"<b>Amount:</b> AED {claim.get('amount', 0)}", styles['Normal']))
    story.append(Paragraph(f"<b>Compliance Score:</b> {claim.get('compliance_score', 0)}/10", styles['Normal']))
    story.append(Paragraph(f"<b>Status:</b> {claim.get('status', 'N/A')}", styles['Normal']))
    story.append(Spacer(1, 0.2*inch))
    story.append(Paragraph(f"<b>Analysis:</b> {claim.get('analysis_text', 'N/A')}", styles['Normal']))
    
    doc.build(story)
    buffer.seek(0)
    
    return {"pdf_data": base64.b64encode(buffer.read()).decode('utf-8')}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()