import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Menu, Globe, ChevronDown, Shield, CheckCircle, Zap } from 'lucide-react';
import { useState, useEffect } from 'react';

const DNAHelix = () => {
  const particles = [];
  const numPairs = 15;
  
  for (let i = 0; i < numPairs; i++) {
    const angle = (i / numPairs) * 360;
    const yPos = (i / numPairs) * 100;
    
    particles.push(
      <div key={`pair-${i}`} style={{ position: 'absolute', top: `${yPos}%`, width: '100%' }}>
        <div 
          className="dna-particle" 
          style={{
            left: `${50 + 30 * Math.cos((angle * Math.PI) / 180)}%`,
            animationDelay: `${i * 0.1}s`
          }}
        />
        <div 
          className="dna-particle" 
          style={{
            left: `${50 - 30 * Math.cos((angle * Math.PI) / 180)}%`,
            animationDelay: `${i * 0.1}s`,
            background: 'linear-gradient(135deg, #7DD3C0, #4DB8AC)'
          }}
        />
        <div 
          className="dna-connector"
          style={{
            left: `${50 - 30 * Math.cos((angle * Math.PI) / 180)}%`,
            width: `${60 * Math.cos((angle * Math.PI) / 180)}%`,
            top: '50%'
          }}
        />
      </div>
    );
  }
  
  return (
    <div className="dna-helix-container">
      <div className="dna-helix">
        {particles}
      </div>
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('intro');
  const [menuOpen, setMenuOpen] = useState(false);

  const sections = [
    { id: 'intro', label: 'Intro' },
    { id: 'about', label: 'About' },
    { id: 'why-us', label: 'Why Us' },
    { id: 'services', label: 'Services' },
    { id: 'contact', label: 'Contact' }
  ];

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-cyan-50 to-teal-50">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="text-2xl font-bold text-teal-600" data-testid="logo">JUSTICHECK</div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" data-testid="language-btn">
              <Globe className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setMenuOpen(!menuOpen)} data-testid="menu-btn">
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </nav>

      {/* Sidebar Navigation */}
      <div className="fixed left-8 top-1/2 transform -translate-y-1/2 z-40 hidden lg:block">
        <div className="space-y-4">
          {sections.map(section => (
            <button
              key={section.id}
              onClick={() => scrollToSection(section.id)}
              className={`block text-sm transition-colors ${
                activeSection === section.id ? 'text-teal-600 font-semibold' : 'text-gray-400 hover:text-teal-500'
              }`}
              data-testid={`nav-${section.id}`}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section id="intro" className="min-h-screen flex items-center justify-center pt-20 px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight" data-testid="hero-heading">
              Verify Medical Bills Against <span className="text-teal-600">Official Guidelines</span>
            </h1>
            <p className="text-base sm:text-lg text-gray-600">
              Ensure healthcare transparency and protect yourself from billing errors. 
              Powered by AI and verified against DHA/DoH standards.
            </p>
            <Button 
              size="lg" 
              className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-6 text-lg rounded-full h-auto"
              onClick={() => navigate('/upload')}
              data-testid="start-verification-btn"
            >
              Start Verification
            </Button>
          </div>
          <div className="flex justify-center">
            <DNAHelix />
          </div>
        </div>
        <button 
          onClick={() => scrollToSection('about')}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-2 text-gray-400 hover:text-teal-600 transition-colors"
          data-testid="scroll-more-btn"
        >
          <span className="text-sm">Scroll for more</span>
          <ChevronDown className="h-5 w-5 animate-bounce" />
        </button>
      </section>

      {/* What is JustiCheck */}
      <section id="about" className="min-h-screen flex items-center justify-center px-6 py-20">
        <div className="max-w-5xl mx-auto text-center space-y-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900" data-testid="about-heading">What is JustiCheck?</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            JustiCheck is an AI-powered medical bill verification platform that analyzes your healthcare bills against 
            official DHA and DoH guidelines. We extract medical codes, verify compliance, and flag any discrepancies 
            to protect you from billing errors and unnecessary charges.
          </p>
          <div className="bg-white rounded-2xl shadow-lg p-8 mt-8">
            <img 
              src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800" 
              alt="Dashboard preview" 
              className="w-full h-64 object-cover rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Why Choose JustiCheck */}
      <section id="why-us" className="min-h-screen flex items-center justify-center px-6 py-20 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center mb-12" data-testid="why-us-heading">
            Why Choose JustiCheck?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-gradient-to-br from-cyan-50 to-teal-50 rounded-2xl p-8 space-y-4" data-testid="feature-patient-protection">
              <div className="w-14 h-14 bg-teal-600 rounded-xl flex items-center justify-center">
                <Shield className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Patient Protection</h3>
              <p className="text-gray-600">Protect yourself from billing errors and unjustified charges with our AI-powered verification.</p>
            </div>
            <div className="bg-gradient-to-br from-cyan-50 to-teal-50 rounded-2xl p-8 space-y-4" data-testid="feature-compliance">
              <div className="w-14 h-14 bg-teal-600 rounded-xl flex items-center justify-center">
                <CheckCircle className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">DHA/DoH Compliance</h3>
              <p className="text-gray-600">Verified against official Dubai Health Authority and Department of Health guidelines.</p>
            </div>
            <div className="bg-gradient-to-br from-cyan-50 to-teal-50 rounded-2xl p-8 space-y-4" data-testid="feature-instant">
              <div className="w-14 h-14 bg-teal-600 rounded-xl flex items-center justify-center">
                <Zap className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900">Instant Verification</h3>
              <p className="text-gray-600">Get real-time analysis and compliance scores within seconds using advanced AI.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section id="services" className="min-h-screen flex items-center justify-center px-6 py-20">
        <div className="max-w-6xl mx-auto text-center space-y-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900" data-testid="stats-heading">Our Impact</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-2" data-testid="stat-claims">
              <div className="text-5xl font-bold text-teal-600">10,000+</div>
              <div className="text-lg text-gray-600">Claims Verified</div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-2" data-testid="stat-savings">
              <div className="text-5xl font-bold text-teal-600">AED 2.5M</div>
              <div className="text-lg text-gray-600">Saved</div>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-8 space-y-2" data-testid="stat-accuracy">
              <div className="text-5xl font-bold text-teal-600">95%</div>
              <div className="text-lg text-gray-600">Accuracy</div>
            </div>
          </div>

          {/* How It Works */}
          <div className="mt-20">
            <h3 className="text-2xl font-bold text-gray-900 mb-8" data-testid="how-it-works-heading">How It Works</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="space-y-4">
                <div className="w-12 h-12 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto">1</div>
                <h4 className="font-semibold text-gray-900">Upload Bill</h4>
                <p className="text-sm text-gray-600">Upload your medical bill image or PDF</p>
              </div>
              <div className="space-y-4">
                <div className="w-12 h-12 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto">2</div>
                <h4 className="font-semibold text-gray-900">AI Analysis</h4>
                <p className="text-sm text-gray-600">Our AI extracts codes and verifies compliance</p>
              </div>
              <div className="space-y-4">
                <div className="w-12 h-12 bg-teal-600 rounded-full flex items-center justify-center text-white font-bold text-xl mx-auto">3</div>
                <h4 className="font-semibold text-gray-900">Get Report</h4>
                <p className="text-sm text-gray-600">Receive detailed compliance report instantly</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compliance Info */}
      <section id="contact" className="min-h-screen flex items-center justify-center px-6 py-20 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl p-10 space-y-4 border-l-4 border-teal-600" data-testid="compliance-card">
            <div className="text-sm text-teal-600 font-semibold">Last Updated: January 2025</div>
            <h3 className="text-2xl font-bold text-gray-900">Accredited & Compliant</h3>
            <p className="text-gray-700">
              JustiCheck operates in full compliance with Dubai Health Authority (DHA) and 
              Department of Health (DoH) regulations. Our verification algorithms are regularly 
              updated to reflect the latest clinical guidelines and billing standards established 
              by UAE healthcare authorities.
            </p>
          </div>

          {/* Footer */}
          <footer className="mt-20 text-center space-y-4">
            <div className="flex justify-center gap-6 text-sm text-gray-600">
              <a href="#" className="hover:text-teal-600">Privacy Policy</a>
              <a href="#" className="hover:text-teal-600">Terms of Service</a>
              <a href="#" className="hover:text-teal-600">Contact Us</a>
            </div>
            <div className="text-sm text-gray-500">
              Powered by <span className="text-teal-600 font-semibold">Google Gemini AI</span>
            </div>
            <div className="text-xs text-gray-400">
              © 2025 JustiCheck. All rights reserved.
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
};

export default Home;