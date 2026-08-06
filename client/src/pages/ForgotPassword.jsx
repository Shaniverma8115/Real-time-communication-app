// pages/ForgotPassword.jsx
// -----------------------------------------------------------------------
// Purpose: Lets a user request a password reset link by email.
// In local dev (NODE_ENV !== production), the backend also returns
// `devResetUrl` directly in the response so you can test the full
// reset flow without configuring a real email provider — we show that
// link on screen ONLY when present, purely as a dev convenience.
// -----------------------------------------------------------------------

import { useState } from "react";
import { Link } from "react-router-dom";
import * as authService from "../services/authService";
import AuthLayout from "../components/AuthLayout";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setDevResetUrl("");
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email);
      setMessage(res.message);
      if (res.devResetUrl) setDevResetUrl(res.devResetUrl);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      badge="Recovery"
      title="Reset your password"
      description="Enter your email and we’ll send you a secure reset link."
      footer={
        <p className="text-center text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-sky-700 hover:text-sky-800">
            Back to login
          </Link>
        </p>
      }
    >
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Reset your password</h1>
      <p className="mb-6 text-sm text-slate-500">Enter your email and we'll send you a reset link.</p>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </div>
      )}
      {devResetUrl && (
        <div className="mb-4 break-all rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <strong>Dev only</strong> (no email server configured yet):{" "}
          <Link to={devResetUrl.replace(window.location.origin, "")} className="font-semibold text-sky-700 underline">
            {devResetUrl}
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
            placeholder="you@example.com"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/20 transition hover:from-sky-500 hover:to-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ForgotPassword;
