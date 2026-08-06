// components/ProtectedRoute.jsx
// -----------------------------------------------------------------------
// Purpose: Wraps routes that require a logged-in user (Dashboard,
// Meeting Room, Profile). If auth state is still loading (checking
// localStorage/token validity), shows a spinner instead of redirecting
// prematurely. If not authenticated, redirects to /login.
// -----------------------------------------------------------------------

import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-10 w-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
