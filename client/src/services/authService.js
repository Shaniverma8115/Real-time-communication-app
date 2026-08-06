// services/authService.js
// -----------------------------------------------------------------------
// Purpose: All HTTP calls related to authentication, in one place.
// AuthContext calls these functions instead of importing `api`
// directly — keeps context/components free of raw endpoint strings.
// -----------------------------------------------------------------------

import api from "./api";

export const register = async ({ name, email, password }) => {
  const { data } = await api.post("/auth/register", { name, email, password });
  return data.data; // { user, token }
};

export const login = async ({ email, password }) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data.data; // { user, token }
};

export const logout = async () => {
  const { data } = await api.post("/auth/logout");
  return data;
};

export const getMe = async () => {
  const { data } = await api.get("/auth/me");
  return data.data.user;
};

export const forgotPassword = async (email) => {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data; // may include devResetUrl outside production
};

export const resetPassword = async (token, password) => {
  const { data } = await api.put(`/auth/reset-password/${token}`, { password });
  return data;
};
