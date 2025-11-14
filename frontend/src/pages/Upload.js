import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Upload as UploadIcon, FileText, TrendingUp, BarChart3, PieChart } from 'lucide-react';
import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Upload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [claimDate, setClaimDate] = useState('');
  const [providerName, setProviderName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [currentFact, setCurrentFact] = useState(0);

  const facts = [
    "Did you know? 30% of medical bills contain errors in the UAE.",
    "Fact: JustiCheck has helped save over AED 2.5M in billing errors.",
    "Tip: Always verify ICD-10 and CPT codes on your medical bills.",
    "Info: DHA requires all procedures to meet medical necessity criteria."
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error('Please upload a medical bill');
      return;
    }

    setUploading(true);

    // Rotate facts during upload
    const factInterval = setInterval(() => {
      setCurrentFact((prev) => (prev + 1) % facts.length);
    }, 3000);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (claimDate) formData.append('claim_date', claimDate);
      if (providerName) formData.append('provider_name', providerName);

      const response = await axios.post(`${API}/upload-claim`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      clearInterval(factInterval);
      toast.success('Claim verified successfully!');
      navigate(`/results/${response.data.claim_id}`);
    } catch (error) {
      clearInterval(factInterval);
      console.error('Upload error:', error);
      toast.error('Failed to verify claim. Please try again.');
      setUploading(false);
    }
  };

  if (uploading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50 flex items-center justify-center">
        <div className="text-center space-y-6">
          <div className="scanning-animation">
            <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-teal-400 to-cyan-400 flex items-center justify-center">
              <FileText className="h-16 w-16 text-white" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900" data-testid="scanning-heading">Scanning Your Bill...</h2>
          <div className="w-64 h-2 bg-gray-200 rounded-full overflow-hidden mx-auto">
            <div className="h-full bg-teal-600 rounded-full animate-pulse" style={{ width: '70%' }}></div>
          </div>
          <p className="text-gray-600 italic" data-testid="fact-text">{facts[currentFact]}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')} data-testid="back-btn">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900" data-testid="upload-heading">Verify New Claim</h1>
          </div>
          <Button 
            variant="outline"
            onClick={() => navigate('/history')}
            data-testid="view-history-btn"
          >
            View History
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-5 gap-6">
          {/* Upload Section (60%) */}
          <div className="lg:col-span-3 space-y-6">
            {/* Progress Steps */}
            <div className="flex items-center justify-center gap-4 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-teal-600 rounded-full flex items-center justify-center text-white text-sm font-bold">1</div>
                <span className="text-sm font-medium text-gray-900">Upload</span>
              </div>
              <div className="h-px w-16 bg-gray-300"></div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 text-sm font-bold">2</div>
                <span className="text-sm font-medium text-gray-500">Analysis</span>
              </div>
              <div className="h-px w-16 bg-gray-300"></div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 text-sm font-bold">3</div>
                <span className="text-sm font-medium text-gray-500">Results</span>
              </div>
            </div>

            {/* Upload Card */}
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
              <div
                className={`border-4 border-dashed rounded-xl p-12 transition-colors ${
                  dragActive ? 'border-teal-600 bg-teal-50' : 'border-gray-300 bg-cyan-50'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                data-testid="drop-zone"
              >
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-teal-600 rounded-xl flex items-center justify-center mx-auto">
                    <UploadIcon className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-gray-900">
                      Drop bill here or{' '}
                      <label className="text-teal-600 hover:text-teal-700 cursor-pointer underline">
                        browse
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*,.pdf"
                          onChange={handleFileChange}
                          data-testid="file-input"
                        />
                      </label>
                    </p>
                    <p className="text-sm text-gray-500 mt-2">JPG, PNG, PDF - Max 10MB</p>
                  </div>
                  {file && (
                    <div className="inline-flex items-center gap-2 bg-teal-50 px-4 py-2 rounded-lg" data-testid="selected-file">
                      <FileText className="h-4 w-4 text-teal-600" />
                      <span className="text-sm text-teal-900 font-medium">{file.name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Optional Fields */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="claim-date">Claim Date (Optional)</Label>
                  <Input
                    id="claim-date"
                    type="date"
                    value={claimDate}
                    onChange={(e) => setClaimDate(e.target.value)}
                    className="mt-1"
                    data-testid="claim-date-input"
                  />
                </div>
                <div>
                  <Label htmlFor="provider-name">Provider Name (Optional)</Label>
                  <Input
                    id="provider-name"
                    type="text"
                    placeholder="e.g., Dubai Healthcare City"
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    className="mt-1"
                    data-testid="provider-name-input"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button
                className="w-full bg-teal-600 hover:bg-teal-700 text-white py-6 text-lg rounded-xl h-auto"
                disabled={!file}
                onClick={handleSubmit}
                data-testid="verify-claim-btn"
              >
                Verify Claim
              </Button>
            </div>
          </div>

          {/* Impact Dashboard (40%) */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-xl font-bold text-gray-900" data-testid="impact-dashboard-heading">Impact Dashboard</h3>
            
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-5 w-5 text-teal-600" />
                <h4 className="font-semibold text-gray-900">Total Savings</h4>
              </div>
              <div className="h-48 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <div className="text-4xl font-bold text-teal-600">AED 2.5M</div>
                  <div className="text-sm text-gray-600 mt-2">Saved this year</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-3">
                <BarChart3 className="h-5 w-5 text-teal-600" />
                <h4 className="font-semibold text-gray-900">Claims Verified</h4>
              </div>
              <div className="h-32 bg-gradient-to-br from-teal-50 to-cyan-50 rounded-lg flex items-center justify-center">
                <div className="text-3xl font-bold text-teal-600">10,247</div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-3">
                <PieChart className="h-5 w-5 text-teal-600" />
                <h4 className="font-semibold text-gray-900">Success Rate</h4>
              </div>
              <div className="relative h-32">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full border-8 border-teal-600 flex items-center justify-center" style={{ borderColor: '#4DB8AC', borderTopColor: 'transparent', transform: 'rotate(45deg)' }}>
                    <span className="text-2xl font-bold text-teal-600" style={{ transform: 'rotate(-45deg)' }}>87%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
              <h4 className="font-semibold text-gray-900">Common Issues</h4>
              <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">Missing Codes 42%</span>
                <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-medium">Overbilling 28%</span>
                <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">Wrong CPT 18%</span>
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">Other 12%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;