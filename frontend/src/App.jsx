import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Home from "./pages/Home";
import StudentLogin from "./pages/StudentLogin";
import CompanyLogin from "./pages/CompanyLogin";
import StudentRegister from "./pages/StudentRegister";
import CompanyRegister from "./pages/CompanyRegister";
import StudentDashboard from "./pages/StudentDashboard";
import CompanyDashboard from "./pages/CompanyDashboard";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import StudentProfile from "./pages/StudentProfile";
import FindJobs from "./pages/FindJobs";
import MyApplications from "./pages/MyApplications";
import ATSResumeTracker from "./pages/ATSResumeTracker";
import AIInterviewPrep from "./pages/AIInterviewPrep";
import { getCompanySession, getStudentSession } from "./elevantaData";

function ProtectedRoute({ role, children }) {
  const session = role === "student" ? getStudentSession() : getCompanySession();
  if (session.role !== role || !session.token) {
    return <Navigate to={role === "student" ? "/student-login" : "/company-login"} replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/student-login" element={<StudentLogin />} />
        <Route path="/company-login" element={<CompanyLogin />} />
        <Route path="/student-register" element={<StudentRegister />} />
        <Route path="/company-register" element={<CompanyRegister />} />
        <Route path="/student-dashboard" element={<ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/company-dashboard" element={<ProtectedRoute role="company"><CompanyDashboard /></ProtectedRoute>} />
        <Route path="/control-panel" element={<AdminLogin />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/student-profile" element={<ProtectedRoute role="student"><StudentProfile /></ProtectedRoute>} />
        <Route path="/find-jobs" element={<ProtectedRoute role="student"><FindJobs /></ProtectedRoute>} />
        <Route path="/my-applications" element={<ProtectedRoute role="student"><MyApplications /></ProtectedRoute>} />
        <Route path="/ats-tracker" element={<ProtectedRoute role="student"><ATSResumeTracker /></ProtectedRoute>} />
        <Route path="/ai-interview-prep" element={<ProtectedRoute role="student"><AIInterviewPrep /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
