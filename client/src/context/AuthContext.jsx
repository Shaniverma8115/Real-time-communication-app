// context/AuthContext.jsx
// -----------------------------------------------------------------------
// Purpose: App-wide authentication state. Wraps the whole app (see
// App.jsx) so any component can read the current user / login status
// via the useAuth() hook (src/hooks/useAuth.js) instead of prop-drilling.
//
// Responsibilities:
//   - Hold `user` and `token` in state
//   - Persist them to localStorage so a page refresh doesn't log you out
//   - On first load, if a token exists, verify it's still valid by
//     calling GET /api/auth/me
//   - Expose loginUser / registerUser / logoutUser actions to consumers
// -----------------------------------------------------------------------

import { createContext, useState, useEffect } from "react";
import * as authService from "../services/authService";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // `loading` is true while we're checking for an existing session on
  // first app load, so protected routes don't briefly flash a "not
  // logged in" state before the check finishes.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const currentUser = await authService.getMe();
        setUser(currentUser);
      } catch {
        // Token was invalid/expired — api.js's response interceptor
        // already cleared localStorage in this case.
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const loginUser = async (credentials) => {
    const { user: loggedInUser, token } = await authService.login(credentials);
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const registerUser = async (formData) => {
    const { user: newUser, token } = await authService.register(formData);
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(newUser));
    setUser(newUser);
    return newUser;
  };

  const logoutUser = async () => {
    try {
      await authService.logout();
    } finally {
      // Always clear local state even if the network call fails —
      // the user should never feel "stuck" logged in on the client.
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setUser(null);
    }
  };

  const value = {
    user,
    isAuthenticated: !!user,
    loading,
    loginUser,
    registerUser,
    logoutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
