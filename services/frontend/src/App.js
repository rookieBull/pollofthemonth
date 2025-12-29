import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import Home from './pages/Home';
import AdminPanel from './components/AdminPanel';

const RECAPTCHA_SITE_KEY = process.env.REACT_APP_RECAPTCHA_SITE_KEY || '';

function App() {
  return (
    <GoogleReCaptchaProvider reCaptchaKey={RECAPTCHA_SITE_KEY}>
      <Router>
        <div className="min-h-screen bg-dark-bg">
          {/* Navigation */}
          <nav className="bg-dark-surface border-b border-dark-border">
            <div className="max-w-7xl mx-auto px-4 py-4">
              <div className="flex justify-center items-center">
                <Link to="/" className="text-2xl font-bold text-white hover:text-primary-400 transition">
                  Poll of the Month
                </Link>
              </div>
            </div>
          </nav>

          {/* Routes */}
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/admin" element={<AdminPanel />} />
          </Routes>
        </div>
      </Router>
    </GoogleReCaptchaProvider>
  );
}

export default App;
