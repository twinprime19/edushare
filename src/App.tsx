import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ClipboardCheck as ChalkboardTeacher } from 'lucide-react';
import SpeakerLogin from './components/SpeakerLogin';
import SpeakerDashboard from './components/SpeakerDashboard';
import StudentView from './components/StudentView';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <nav className="bg-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center">
                <ChalkboardTeacher className="h-8 w-8 text-indigo-600" />
                <span className="ml-2 text-xl font-semibold text-gray-900">EduShare</span>
              </div>
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/speaker" element={<Navigate to="/speaker/login" replace />} />
            <Route path="/speaker/login" element={<SpeakerLogin />} />
            <Route path="/speaker/dashboard" element={<SpeakerDashboard />} />
            <Route path="/" element={<StudentView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;