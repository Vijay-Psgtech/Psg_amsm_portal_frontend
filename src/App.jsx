import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';
import useAutoLogout from './hooks/useAutoLogout.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Pillars = lazy(() => import('./pages/Pillars.jsx'));
const Frameworks = lazy(() => import('./pages/Frameworks.jsx'));
const Journey = lazy(() => import('./pages/Journey.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword.jsx'));
const VerifyOtp = lazy(() => import('./pages/VerifyOtp.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));
const Biodata = lazy(() => import('./pages/Biodata.jsx'));
const StudentPortal = lazy(() => import('./pages/StudentPortal.jsx'));
const MentorPortal = lazy(() => import('./pages/MentorPortal.jsx'));
const PrincipalPortal = lazy(() => import('./pages/PrincipalPortal.jsx'));
const MentorResumeSubmission = lazy(() => import('./pages/MentorResumeSubmission.jsx'));
const AdminPortal = lazy(() => import('./pages/AdminPortal.jsx'));

export default function App() {
  useAutoLogout(); // Automatically logs out the user after a period of inactivity
  return (
    <>
      <ScrollToTop />
      <Suspense
        fallback={
          <div className="loader" role="status" aria-live="polite">
            <div className="loader__card">
              <div className="loader__brand" aria-hidden="true">
                <span className="loader__brand-mark">P</span>
                <span className="loader__brand-name">PSG TECH</span>
              </div>
              <span className="loader__spinner" aria-hidden="true" />
              <p className="loader__title">Preparing your portal</p>
              <p className="loader__message">Getting everything ready for you...</p>
              <span className="loader__progress" aria-hidden="true">
                <span />
              </span>
            </div>
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pillars" element={<ProtectedRoute><Pillars /></ProtectedRoute>} />
          <Route path="/frameworks" element={<ProtectedRoute><Frameworks /></ProtectedRoute>} />
          <Route path="/journey" element={<ProtectedRoute><Journey /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute role="coordinator"><Dashboard /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/principal/login" element={<Login fixedRole="principal" />} />
          <Route path="/admin/login" element={<Login fixedRole="admin" />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile" element={<Biodata />} />
          <Route path="/mentor/resume" element={<MentorResumeSubmission />} />
          <Route path="/student/*" element={<ProtectedRoute role="mentee"><StudentPortal /></ProtectedRoute>} />
          <Route path="/mentor/*" element={<ProtectedRoute role="mentor"><MentorPortal /></ProtectedRoute>} />
          <Route path="/principal" element={<ProtectedRoute role="principal"><PrincipalPortal /></ProtectedRoute>} />
          <Route path="/admin/*" element={<ProtectedRoute role="admin"><AdminPortal /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
