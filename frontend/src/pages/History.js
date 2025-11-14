import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const History = () => {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [filter, setFilter] = useState('all');
  const [stats, setStats] = useState({ total_claims: 0, passed: 0, flagged: 0, total_savings: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClaims();
    fetchStats();
  }, []);

  const fetchClaims = async () => {
    try {
      const response = await axios.get(`${API}/claims`);
      setClaims(response.data);
    } catch (error) {
      console.error('Error fetching claims:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const filteredClaims = claims.filter(claim => {
    if (filter === 'all') return true;
    if (filter === 'passed') return claim.status === 'PASS';
    if (filter === 'flagged') return claim.status === 'FLAGGED';
    return true;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')} data-testid="back-btn">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900" data-testid="history-heading">Claims History</h1>
          </div>
          <Button 
            className="bg-teal-600 hover:bg-teal-700 text-white"
            onClick={() => navigate('/upload')}
            data-testid="new-claim-btn"
          >
            New Claim
          </Button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-4">
              <Filter className="h-5 w-5 text-gray-400" />
              <div className="flex gap-2">
                <Button
                  variant={filter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('all')}
                  className={filter === 'all' ? 'bg-teal-600 hover:bg-teal-700' : ''}
                  data-testid="filter-all"
                >
                  All
                </Button>
                <Button
                  variant={filter === 'passed' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('passed')}
                  className={filter === 'passed' ? 'bg-green-600 hover:bg-green-700' : ''}
                  data-testid="filter-passed"
                >
                  Passed
                </Button>
                <Button
                  variant={filter === 'flagged' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter('flagged')}
                  className={filter === 'flagged' ? 'bg-red-600 hover:bg-red-700' : ''}
                  data-testid="filter-flagged"
                >
                  Flagged
                </Button>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full" data-testid="claims-table">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Provider</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Procedure</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">Loading claims...</td>
                      </tr>
                    ) : filteredClaims.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-500">No claims found</td>
                      </tr>
                    ) : (
                      filteredClaims.map((claim, index) => (
                        <tr key={claim.id} className="hover:bg-gray-50" data-testid={`claim-row-${index}`}>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {claim.claim_date || new Date(claim.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{claim.provider_name || 'N/A'}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">AED {claim.amount?.toFixed(2) || '0.00'}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{claim.cpt_code || 'N/A'}</td>
                          <td className="px-6 py-4">
                            <Badge 
                              className={claim.status === 'PASS' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                              data-testid={`status-${index}`}
                            >
                              {claim.status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4">
                            <Button
                              variant="link"
                              className="text-teal-600 hover:text-teal-700 p-0"
                              onClick={() => navigate(`/results/${claim.id}`)}
                              data-testid={`view-details-${index}`}
                            >
                              View Details
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="border-t border-gray-200 px-6 py-4 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Showing {filteredClaims.length} of {claims.length} claims
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled data-testid="prev-page-btn">
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled data-testid="next-page-btn">
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Stats */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6 space-y-4" data-testid="summary-card">
              <h3 className="text-lg font-semibold text-gray-900">Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Claims</span>
                  <span className="text-lg font-bold text-gray-900">{stats.total_claims}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Passed</span>
                  <span className="text-lg font-bold text-green-600">{stats.passed}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Flagged</span>
                  <span className="text-lg font-bold text-red-600">{stats.flagged}</span>
                </div>
                <div className="border-t border-gray-200 pt-3 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Savings</span>
                    <span className="text-xl font-bold text-teal-600">AED {stats.total_savings}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default History;