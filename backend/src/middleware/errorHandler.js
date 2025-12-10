/**
 * Centralized error handling middleware
 */

// 404 handler - place after all routes
const notFound = (req, res, next) => {
  const err = new Error('Route Not Found');
  err.status = 404;
  next(err);
};

// Global error handler (4 params tells Express this is an error handler)
const errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  console.error(`[Error ${status}] ${message}`);
  if (status === 500) {
    console.error(err.stack);
  }

  res.status(status).json({
    error: {
      message,
      status,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
};

module.exports = { notFound, errorHandler };