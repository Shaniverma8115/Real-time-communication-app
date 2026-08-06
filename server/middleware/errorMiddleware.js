// middleware/errorMiddleware.js
// -----------------------------------------------------------------------
// Purpose: Centralized error handling for the Express app.
// Instead of writing try/catch + custom error responses in every
// controller, controllers can just `throw` or call `next(error)` and
// this middleware will format a consistent JSON error response.
// -----------------------------------------------------------------------

/**
 * notFound
 * Runs when no route matches the incoming request.
 * Converts the "unmatched route" case into a proper 404 Error object
 * and forwards it to errorHandler via next().
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * errorHandler
 * Final error-handling middleware (must have 4 args so Express
 * recognizes it as an error handler). Formats every error as JSON
 * and hides stack traces in production for security.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // If a controller already set a status code (e.g. 400), keep it.
  // Otherwise default to 500 (Internal Server Error).
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;

  // Always log the full error server-side, regardless of environment —
  // this is what shows up in your terminal so you can debug 500s
  // without having to inspect the (production-safe, stack-trace-free)
  // JSON response the client actually receives.
  console.error(`[${req.method} ${req.originalUrl}] ${statusCode}:`, err);

  res.status(statusCode).json({
    success: false,
    message: err.message,
    // Only expose the stack trace in development for debugging.
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};

module.exports = { notFound, errorHandler };
