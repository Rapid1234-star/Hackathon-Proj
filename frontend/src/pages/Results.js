import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, AlertTriangle, CheckCircle, Copy, ExternalLink, MessageCircle, X, Plus, Mic, Send } from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Results = () => {
  const navigate = useNavigate();
  const { claimId } = useParams();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [confetti, setConfetti] = useState([]);

  useEffect(() => {
    fetchClaim();
  }, [claimId]);

  useEffect(() => {
    if (claim && claim.status === 'PASS') {
      // Trigger confetti
      const newConfetti = [];
      for (let i = 0; i < 50; i++) {
        newConfetti.push({
          id: i,
          left: Math.random() * 100,
          delay: Math.random() * 3,
          color: ['#4DB8AC', '#7DD3C0', '#48BB78', '#68D391'][Math.floor(Math.random() * 4)]
        });
      }
      setConfetti(newConfetti);
    }
  }, [claim]);

  const fetchClaim = async () => {
    try {
      const response = await axios.get(`${API}/claims/${claimId}`);
      setClaim(response.data);
      
      // Initialize chat with context
      if (response.data.status === 'FLAGGED') {
        setChatMessages([{
          role: 'bot',
          text: `I can help you understand why your claim was flagged. Your compliance score is ${response.data.compliance_score}/10. What would you like to know?`
        }]);
      } else {
        setChatMessages([{
          role: 'bot',
          text: `Congratulations! Your claim passed with a score of ${response.data.compliance_score}/10. How can I help you?`
        }]);
      }
    } catch (error) {
      console.error('Error fetching claim:', error);
      toast.error('Failed to load claim details');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatMessages([...chatMessages, { role: 'user', text: userMessage }]);
    setChatInput('');
    setSendingMessage(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        claim_id: claimId,
        message: userMessage
      });
      
      setChatMessages(prev => [...prev, { role: 'bot', text: response.data.response }]);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDownloadReport = async () => {
    try {
      const response = await axios.get(`${API}/download-report/${claimId}`);
      const pdfData = response.data.pdf_data;
      
      // Create blob and download
      const blob = new Blob([Uint8Array.from(atob(pdfData), c => c.charCodeAt(0))], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `justicheck_report_${claimId}.pdf`;
      a.click();
      
      toast.success('Report downloaded successfully!');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download report');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-16 h-16 border-4 border-teal-600 border-t-transparent rounded-full mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Claim not found</p>
          <Button onClick={() => navigate('/')} className="mt-4">Go Home</Button>
        </div>
      </div>
    );
  }

  const isFlagged = claim.status === 'FLAGGED';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50 relative">
      {/* Confetti */}
      {confetti.map(c => (
        <div
          key={c.id}
          className="confetti"
          style={{
            left: `${c.left}%`,
            animationDelay: `${c.delay}s`,
            background: c.color
          }}
        />
      ))}

      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/history')} data-testid="back-btn">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900" data-testid="results-heading">Verification Results</h1>
          </div>
        </div>
      </header>

      {/* Alert Banner */}
      <div className={`w-full py-4 px-6 ${
        isFlagged ? 'bg-red-500' : 'bg-green-500'
      }`} data-testid="alert-banner">
        <div className="max-w-7xl mx-auto flex items-center gap-3 text-white">
          {isFlagged ? (
            <>
              <AlertTriangle className="h-6 w-6" />
              <span className="text-lg font-semibold">Compliance Issue Detected</span>
            </>
          ) : (
            <>
              <CheckCircle className="h-6 w-6" />
              <span className="text-lg font-semibold">Claim Verified Successfully</span>
            </>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Claim Details Card */}
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
              <h2 className="text-2xl font-bold text-gray-900" data-testid="claim-details-heading">Claim Details</h2>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Provider</div>
                  <div className="text-lg font-semibold text-gray-900" data-testid="provider-name">{claim.provider_name || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Date</div>
                  <div className="text-lg font-semibold text-gray-900">{claim.claim_date || new Date(claim.created_at).toLocaleDateString()}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Amount</div>
                  <div className="text-lg font-semibold text-gray-900">AED {claim.amount?.toFixed(2) || '0.00'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Status</div>
                  <Badge className={isFlagged ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'} data-testid="status-badge">
                    {claim.status}
                  </Badge>
                </div>
              </div>

              {/* Extracted Codes */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">Extracted Codes</h3>
                <div className="flex gap-3 flex-wrap">
                  {claim.icd_code && claim.icd_code.split(',').map((code, i) => (
                    <div key={i} className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-lg">
                      <span className="text-sm font-mono text-gray-900">{code.trim()}</span>
                      <button className="text-gray-500 hover:text-teal-600" data-testid={`copy-icd-${i}`}>
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {claim.cpt_code && claim.cpt_code.split(',').map((code, i) => (
                    <div key={i} className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-lg">
                      <span className="text-sm font-mono text-gray-900">{code.trim()}</span>
                      <button className="text-gray-500 hover:text-teal-600" data-testid={`copy-cpt-${i}`}>
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Compliance Analysis Card */}
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
              <h2 className="text-2xl font-bold text-gray-900" data-testid="compliance-heading">Compliance Analysis</h2>
              
              {/* Score Badge */}
              <div className="flex items-center justify-center py-8">
                <div className={`w-32 h-32 rounded-full flex items-center justify-center ${
                  isFlagged ? 'bg-red-100 border-4 border-red-500' : 'bg-green-100 border-4 border-green-500'
                }`}>
                  <div className="text-center">
                    <div className={`text-4xl font-bold ${
                      isFlagged ? 'text-red-600' : 'text-green-600'
                    }`} data-testid="compliance-score">
                      {claim.compliance_score}
                    </div>
                    <div className="text-sm text-gray-600">/10</div>
                  </div>
                </div>
              </div>

              {/* Analysis Text */}
              <div className="bg-gray-50 rounded-xl p-6">
                <p className="text-gray-700 leading-relaxed" data-testid="analysis-text">{claim.analysis_text}</p>
              </div>

              {/* Timeline */}
              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Processing Timeline</h3>
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center text-white text-sm">✓</div>
                    <div className="text-xs text-gray-500 mt-1">Submitted</div>
                  </div>
                  <div className="h-px flex-1 bg-gray-300"></div>
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center text-white text-sm">✓</div>
                    <div className="text-xs text-gray-500 mt-1">Analyzed</div>
                  </div>
                  <div className="h-px flex-1 bg-gray-300"></div>
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm ${
                      isFlagged ? 'bg-red-600' : 'bg-green-600'
                    }`}>✓</div>
                    <div className="text-xs text-gray-500 mt-1">{isFlagged ? 'Flagged' : 'Approved'}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Regulatory References */}
            {claim.guidelines_cited && claim.guidelines_cited.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
                <h2 className="text-2xl font-bold text-gray-900" data-testid="guidelines-heading">Regulatory References</h2>
                <div className="space-y-4">
                  {claim.guidelines_cited.slice(0, 2).map((guideline, i) => (
                    <div key={i} className="border-l-4 border-teal-600 bg-teal-50 rounded-lg p-6 space-y-2">
                      <div className="text-sm font-semibold text-teal-900">{guideline.includes('DHA') ? 'Dubai Health Authority' : 'Department of Health'}</div>
                      <div className="text-gray-900 font-medium">{guideline}</div>
                      <Button variant="link" className="text-teal-600 hover:text-teal-700 p-0 h-auto">
                        View Full Guideline <ExternalLink className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              <Button
                className={`flex-1 py-6 text-lg h-auto ${
                  isFlagged ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
                } text-white`}
                onClick={handleDownloadReport}
                data-testid="download-report-btn"
              >
                <Download className="h-5 w-5 mr-2" />
                {isFlagged ? 'Download Audit Report' : 'Download Verification Certificate'}
              </Button>
              {isFlagged && (
                <Button variant="outline" className="py-6 text-lg h-auto" data-testid="dispute-btn">
                  File Dispute
                </Button>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
              <h3 className="font-semibold text-gray-900">Next Steps</h3>
              <ol className="space-y-3 text-sm text-gray-600 list-decimal list-inside">
                {isFlagged ? (
                  <>
                    <li>Review the compliance analysis</li>
                    <li>Download the audit report</li>
                    <li>Contact your provider if needed</li>
                    <li>File a dispute if you disagree</li>
                  </>
                ) : (
                  <>
                    <li>Download your certificate</li>
                    <li>Keep for your records</li>
                    <li>Submit to insurance if required</li>
                  </>
                )}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {/* Floating AI Agent Button */}
      <button
        className="fixed bottom-8 right-8 w-20 h-20 bg-teal-600 hover:bg-teal-700 rounded-full shadow-2xl flex items-center justify-center text-white transition-transform hover:scale-110 z-40"
        onClick={() => setChatOpen(true)}
        data-testid="ai-agent-btn"
      >
        <MessageCircle className="h-8 w-8" />
      </button>

      {/* Chat Overlay */}
      {chatOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/35 backdrop-blur-sm z-50"
            onClick={() => setChatOpen(false)}
            data-testid="chat-overlay"
          ></div>
          <div className="fixed right-8 top-1/2 transform -translate-y-1/2 w-[500px] h-[650px] bg-white rounded-2xl shadow-2xl z-50 flex flex-col" data-testid="chat-card">
            {/* Chat Header */}
            <div className="relative h-32 bg-gradient-to-br from-teal-400 to-cyan-400 rounded-t-2xl flex items-center justify-center">
              <div className="absolute top-4 right-4">
                <button 
                  onClick={() => setChatOpen(false)} 
                  className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white"
                  data-testid="close-chat-btn"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="text-center text-white">
                <div className="w-16 h-16 bg-white/20 rounded-full mx-auto mb-2 flex items-center justify-center">
                  <MessageCircle className="h-8 w-8" />
                </div>
                <h3 className="font-semibold text-lg">JustiCheck AI</h3>
                <p className="text-sm text-white/80">Here to help you understand your results</p>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4" data-testid="chat-messages">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user' 
                      ? 'bg-teal-600 text-white ml-auto' 
                      : 'bg-cyan-50 text-gray-900'
                  }`}>
                    {msg.role === 'bot' && (
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-6 h-6 bg-teal-600 rounded-full flex items-center justify-center">
                          <MessageCircle className="h-4 w-4 text-white" />
                        </div>
                        <span className="text-xs font-semibold text-gray-600">AI Assistant</span>
                      </div>
                    )}
                    <p className="text-sm">{msg.text}</p>
                  </div>
                </div>
              ))}
              {sendingMessage && (
                <div className="flex justify-start">
                  <div className="bg-cyan-50 rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="px-6 py-3 border-t border-gray-200">
              <div className="flex gap-2 flex-wrap">
                <button 
                  className="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs hover:bg-teal-100"
                  onClick={() => setChatInput('Explain my score')}
                  data-testid="quick-action-1"
                >
                  Explain my score
                </button>
                <button 
                  className="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs hover:bg-teal-100"
                  onClick={() => setChatInput('How to dispute?')}
                  data-testid="quick-action-2"
                >
                  How to dispute?
                </button>
                <button 
                  className="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-xs hover:bg-teal-100"
                  onClick={() => setChatInput('Download report')}
                  data-testid="quick-action-3"
                >
                  Download report
                </button>
              </div>
            </div>

            {/* Chat Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="flex-shrink-0">
                  <Plus className="h-5 w-5" />
                </Button>
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask me anything..."
                  className="flex-1"
                  data-testid="chat-input"
                />
                <Button variant="ghost" size="icon" className="flex-shrink-0">
                  <Mic className="h-5 w-5" />
                </Button>
                <Button 
                  size="icon" 
                  className="bg-teal-600 hover:bg-teal-700 text-white flex-shrink-0"
                  onClick={handleSendMessage}
                  disabled={sendingMessage}
                  data-testid="send-message-btn"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Results;