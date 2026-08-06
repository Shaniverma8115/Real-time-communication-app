// services/api.js
// -----------------------------------------------------------------------
// Purpose: Single, pre-configured Axios instance used by every service
// file in the app (authService, meetingService, etc.) instead of each
// one calling axios directly. This gives us one place to:
//   - set the base URL
//   - attach the JWT token to every request automatically
//   - handle 401 (expired/invalid token) responses globally
// -----------------------------------------------------------------------

import axios from "axios";

// In dev, Vite's proxy (see vite.config.js) forwards "/api" to the
// backend, so we can safely use a relative base URL here. In production
// this would be the deployed backend URL (set via an env variable).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

// Request interceptor: runs before every request is sent.
// Attaches the JWT (if present in localStorage) as a Bearer token.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: runs after every response is received.
// If the backend says the token is invalid/expired (401), clear the
// stored session so the user is treated as logged out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
    return Promise.reject(error);
  }
);

export default api;
