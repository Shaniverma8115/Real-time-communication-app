// hooks/useAuth.js
// -----------------------------------------------------------------------
// Purpose: Thin convenience hook so components write
//   const { user, loginUser } = useAuth();
// instead of importing useContext + AuthContext everywhere. Also throws
// a clear error if it's ever used outside <AuthProvider>, which is much
// easier to debug than a silent `undefined`.
// -----------------------------------------------------------------------

import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return context;
};
