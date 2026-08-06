// services/userService.js
// -----------------------------------------------------------------------
// Purpose: All HTTP calls related to the user's own profile.
// -----------------------------------------------------------------------

import api from "./api";

export const getProfile = async () => {
  const { data } = await api.get("/users/profile");
  return data.data.user;
};

export const updateProfile = async ({ name, avatar }) => {
  const { data } = await api.put("/users/profile", { name, avatar });
  return data.data.user;
};
