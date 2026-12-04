import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import Home from './pages/Home.jsx';
import Pillars from './pages/Pillars.jsx';
import Frameworks from './pages/Frameworks.jsx';
import Journey from './pages/Journey.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import VerifyOtp from './pages/VerifyOtp.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Biodata from './pages/Biodata.jsx';
import StudentPortal from './pages/StudentPortal.jsx';
import MentorPortal from './pages/MentorPortal.jsx';
import PrincipalPortal from './pages/PrincipalPortal.jsx';
import MentorResumeSubmission from './pages/MentorResumeSubmission.jsx';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/pillars" element={<ProtectedRoute><Pillars /></ProtectedRoute>} />
        <Route path="/frameworks" element={<ProtectedRoute><Frameworks /></ProtectedRoute>} />
        <Route path="/journey" element={<ProtectedRoute><Journey /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute role="coordinator"><Dashboard /></ProtectedRoute>} />
        <Route path="/login" element={<Login />} />
        <Route path="/principal/login" element={<Login fixedRole="principal" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/profile" element={<Biodata />} />
        <Route path="/mentor/resume" element={<MentorResumeSubmission />} />
        <Route path="/student/*" element={<ProtectedRoute role="mentee"><StudentPortal /></ProtectedRoute>} />
        <Route path="/mentor/*" element={<ProtectedRoute role="mentor"><MentorPortal /></ProtectedRoute>} />
        <Route path="/principal" element={<ProtectedRoute role="principal"><PrincipalPortal /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
