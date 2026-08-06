// components/Navbar.jsx
// -----------------------------------------------------------------------
// Purpose: Top navigation bar shown on every protected page (Dashboard,
// Profile). Shows the app name, a link to Profile, and a Logout button.
// -----------------------------------------------------------------------

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const Navbar = () => {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutUser();
    navigate("/login");
  };

  return (
    <nav className="border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/dashboard" className="text-lg font-semibold tracking-tight text-slate-900">
          RealTime App
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/profile"
            className="text-sm text-slate-600 transition hover:text-slate-900"
          >
            {user?.name}
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            Log Out
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
