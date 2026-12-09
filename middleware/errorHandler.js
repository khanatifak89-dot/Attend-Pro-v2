const logger = require('../utils/logger');

// Async error handler wrapper
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

// 404 Not Found handler
const notFoundHandler = (req, res, next) => {
    res.status(404).render('error', {
        message: 'Page not found',
        error: { status: 404 },
        user: req.user || null
    });
};

// Global error handler
const errorHandler = (err, req, res, next) => {
    logger.error('Error:', {
        message: err.message,
        stack: err.stack,
        url: req.url,
        method: req.method,
        userId: req.user?._id
    });
    
    // Mongoose validation error
    if (err.name === 'ValidationError') {
        return res.status(400).render('error', {
            message: 'Validation Error',
            error: err,
            user: req.user || null
        });
    }
    
    // Mongoose duplicate key error
    if (err.code === 11000) {
        return res.status(400).render('error', {
            message: 'Duplicate entry. This record already exists.',
            error: err,
            user: req.user || null
        });
    }
    
    // Default error
    const status = err.status || 500;
    const message = process.env.NODE_ENV === 'production' 
        ? 'Something went wrong' 
        : err.message;
    
    res.status(status).render('error', {
        message,
        error: process.env.NODE_ENV === 'production' ? {} : err,
        user: req.user || null
    });
};

// Rate limiting error handler
const rateLimitHandler = (req, res) => {
    res.status(429).render('error', {
        message: 'Too many requests. Please try again later.',
        error: { status: 429 },
        user: req.user || null
    });
};

module.exports = {
    asyncHandler,
    notFoundHandler,
    errorHandler,
    rateLimitHandler
};
