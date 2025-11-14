#!/usr/bin/env python3

import requests
import sys
import json
import base64
import io
from PIL import Image
from datetime import datetime

class JustiCheckAPITester:
    def __init__(self, base_url="https://medaudit-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def create_test_image(self):
        """Create a simple test medical bill image"""
        # Create a simple image with text that looks like a medical bill
        img = Image.new('RGB', (800, 600), color='white')
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG')
        img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
        
        return img_base64

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'N/A')}"
            self.log_test("Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("Root Endpoint", False, str(e))
            return False

    def test_upload_claim(self):
        """Test claim upload with a test image"""
        try:
            # Create test image data
            img_data = self.create_test_image()
            
            # Create a simple test file
            files = {
                'file': ('test_bill.jpg', base64.b64decode(img_data), 'image/jpeg')
            }
            data = {
                'claim_date': '2025-01-15',
                'provider_name': 'Test Medical Center'
            }
            
            response = requests.post(f"{self.api_url}/upload-claim", files=files, data=data, timeout=30)
            success = response.status_code == 200
            
            if success:
                result = response.json()
                claim_id = result.get('claim_id')
                details = f"Status: {response.status_code}, Claim ID: {claim_id}"
                self.claim_id = claim_id  # Store for other tests
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Upload Claim", success, details)
            return success, getattr(self, 'claim_id', None)
            
        except Exception as e:
            self.log_test("Upload Claim", False, str(e))
            return False, None

    def test_get_claims(self):
        """Test getting all claims"""
        try:
            response = requests.get(f"{self.api_url}/claims", timeout=10)
            success = response.status_code == 200
            
            if success:
                claims = response.json()
                details = f"Status: {response.status_code}, Claims count: {len(claims)}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Get Claims", success, details)
            return success
            
        except Exception as e:
            self.log_test("Get Claims", False, str(e))
            return False

    def test_get_claim_by_id(self, claim_id):
        """Test getting a specific claim by ID"""
        if not claim_id:
            self.log_test("Get Claim by ID", False, "No claim ID available")
            return False
            
        try:
            response = requests.get(f"{self.api_url}/claims/{claim_id}", timeout=10)
            success = response.status_code == 200
            
            if success:
                claim = response.json()
                details = f"Status: {response.status_code}, Provider: {claim.get('provider_name', 'N/A')}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Get Claim by ID", success, details)
            return success
            
        except Exception as e:
            self.log_test("Get Claim by ID", False, str(e))
            return False

    def test_chat(self, claim_id):
        """Test chat functionality"""
        if not claim_id:
            self.log_test("Chat", False, "No claim ID available")
            return False
            
        try:
            chat_data = {
                "claim_id": claim_id,
                "message": "Can you explain my compliance score?"
            }
            
            response = requests.post(f"{self.api_url}/chat", json=chat_data, timeout=20)
            success = response.status_code == 200
            
            if success:
                result = response.json()
                details = f"Status: {response.status_code}, Response length: {len(result.get('response', ''))}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Chat", success, details)
            return success
            
        except Exception as e:
            self.log_test("Chat", False, str(e))
            return False

    def test_stats(self):
        """Test statistics endpoint"""
        try:
            response = requests.get(f"{self.api_url}/stats", timeout=10)
            success = response.status_code == 200
            
            if success:
                stats = response.json()
                details = f"Status: {response.status_code}, Total claims: {stats.get('total_claims', 0)}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Stats", success, details)
            return success
            
        except Exception as e:
            self.log_test("Stats", False, str(e))
            return False

    def test_download_report(self, claim_id):
        """Test report download"""
        if not claim_id:
            self.log_test("Download Report", False, "No claim ID available")
            return False
            
        try:
            response = requests.get(f"{self.api_url}/download-report/{claim_id}", timeout=15)
            success = response.status_code == 200
            
            if success:
                result = response.json()
                pdf_data = result.get('pdf_data', '')
                details = f"Status: {response.status_code}, PDF data length: {len(pdf_data)}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text[:200]}"
            
            self.log_test("Download Report", success, details)
            return success
            
        except Exception as e:
            self.log_test("Download Report", False, str(e))
            return False

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting JustiCheck API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 50)
        
        # Test basic connectivity
        if not self.test_root_endpoint():
            print("❌ Root endpoint failed - stopping tests")
            return self.get_results()
        
        # Test upload and get claim ID
        upload_success, claim_id = self.test_upload_claim()
        
        # Test other endpoints
        self.test_get_claims()
        self.test_get_claim_by_id(claim_id)
        self.test_chat(claim_id)
        self.test_stats()
        self.test_download_report(claim_id)
        
        return self.get_results()

    def get_results(self):
        """Get test results summary"""
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print("\n" + "=" * 50)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed ({success_rate:.1f}%)")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
        else:
            print("⚠️  Some tests failed - check details above")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": success_rate,
            "test_details": self.test_results
        }

def main():
    tester = JustiCheckAPITester()
    results = tester.run_all_tests()
    
    # Return appropriate exit code
    return 0 if results["passed_tests"] == results["total_tests"] else 1

if __name__ == "__main__":
    sys.exit(main())