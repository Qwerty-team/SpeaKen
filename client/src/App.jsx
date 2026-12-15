import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { SeasonalThemeProvider } from "@/context/SeasonalTheme";
import { AuthProvider, useAuth } from "@/context/Auth";
import { ROLES, homeFor, roleOf } from "@/lib/roles";

import Login from "@/pages/Login";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Register from "@/pages/Register";
import Home from "@/pages/Home";
import History from "@/pages/History";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import Vocabulary from "@/pages/Vocabulary";
import Assignments from "@/pages/Assignments";
import InstructorDashboard from "@/pages/InstructorDashboard";
import AdminDashboard from "@/pages/AdminDashboard";

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  return children;
}

// Only lets users with one of the given roles in. Everyone else is sent to their own home page
// (students to practice, instructors to their class, admins to the admin page).
// This only hides pages in the browser — the server must check the role too (requireRole).
function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-primary" />
      </div>
    );
  }

  if (!user) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }

  if (!roles.includes(roleOf(user))) {
    return <Navigate to={homeFor(user).path} replace />;
  }

  return children;
}

// Practice, progress and vocabulary are student features.
const STUDENT_ONLY = [ROLES.STUDENT];

export default function App() {
  return (
    <SeasonalThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/"
              element={
                <RequireRole roles={STUDENT_ONLY}>
                  <Home />
                </RequireRole>
              }
            />
            <Route
              path="/history"
              element={
                <RequireRole roles={STUDENT_ONLY}>
                  <History />
                </RequireRole>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <Profile />
                </RequireAuth>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireAuth>
                  <Settings />
                </RequireAuth>
              }
            />
            {["/assignments", "/assignments/:id"].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <RequireRole roles={STUDENT_ONLY}>
                    <Assignments />
                  </RequireRole>
                }
              />
            ))}
            {["/vocabulary", "/vocabulary/:level", "/vocabulary/:level/:topicId"].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <RequireRole roles={STUDENT_ONLY}>
                    <Vocabulary />
                  </RequireRole>
                }
              />
            ))}
            {/* Staff areas. Only these roles can open them. */}
            <Route
              path="/instructor"
              element={
                <RequireRole roles={[ROLES.INSTRUCTOR, ROLES.ADMIN]}>
                  <InstructorDashboard />
                </RequireRole>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireRole roles={[ROLES.ADMIN]}>
                  <AdminDashboard />
                </RequireRole>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </SeasonalThemeProvider>
  );
}
