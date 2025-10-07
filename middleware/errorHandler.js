/**
 * Centralized error handler for Express.
 * @param {Error} err - The error object.
 * @param {import('express').Request} req - The Express request object.
 * @param {import('express').Response} res - The Express response object.
 * @param {import('express').NextFunction} next - The next middleware function.
 */
function errorHandler(err, req, res, next) {
  console.error(err); // Log the full error for debugging

  // Determine a safe, user-friendly message
  const statusCode = err.statusCode || 500;
  const message = (statusCode < 500) ? err.message : 'An unexpected error occurred on the server.';

  // Send a JSON response
  res.status(statusCode).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }), // Include stack in dev mode
  });
}

module.exports = errorHandler;
