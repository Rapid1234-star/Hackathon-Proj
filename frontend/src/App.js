import { BrowserRouter, Routes, Route } from 'react-router-dom';
import '@/App.css';
import Home from '@/pages/Home';
import History from '@/pages/History';
import Upload from '@/pages/Upload';
import Results from '@/pages/Results';
import { Toaster } from '@/components/ui/sonner';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/history" element={<History />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/results/:claimId" element={<Results />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;