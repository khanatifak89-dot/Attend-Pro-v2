// Set timezone to IST (India Standard Time)
process.env.TZ = 'Asia/Kolkata';

require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const compression = require('compression');
const cors = require('cors');

// Import configuration
const { connectDatabase, createIndexes } = require('./config/database');
const { getSessionConfig } = require('./config/session');
const logger = require('./utils/logger');
const { startScheduler } = require('./utils/scheduler');

// Load models and associations
require('./models');

// Import middleware
const { securityHeaders, apiLimiter } = require('./middleware/security');
const { sanitizeInputs } = require('./middleware/validation');
const { userToViews } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const viewHelpers = require('./middleware/view-helpers');

// Import routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const classRoutes = require('./routes/class');
const attendanceRoutes = require('./routes/attendance');
const qrAttendanceRoutes = require('./routes/qr-attendance');
const studentRoutes = require('./routes/student');
const analyticsRoutes = require('./routes/analytics');
const leaveRoutes = require('./routes/leave');
const notificationRoutes = require('./routes/notification');
const announcementRoutes = require('./routes/announcement');
const reportRoutes = require('./routes/report');
const userRoutes = require('./routes/user');
const adminRoutes = require('./routes/admin');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (for deployment behind reverse proxy)
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

// Security middleware
app.use(securityHeaders);

// Compression
app.use(compression());

// CORS
if (process.env.NODE_ENV === 'development') {
    app.use(cors());
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInputs);

// Static files
app.use(express.static(path.join(__dirname, 'public'), {
    maxAge: process.env.NODE_ENV === 'production' ? '7d' : '0'
}));

// View engine
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Session configuration
app.use(session(getSessionConfig()));

// Make user available to all views
app.use(userToViews);

// View helpers middleware (provides common variables to all views)
app.use(viewHelpers);

// Make config available to views
app.use((req, res, next) => {
    res.locals.config = {
        NODE_ENV: process.env.NODE_ENV,
        BASE_URL: process.env.BASE_URL,
        ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true',
        MINIMUM_ATTENDANCE: process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75
    };
    next();
});

// Routes
app.use('/', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/class', classRoutes);
app.use('/attendance', attendanceRoutes);
app.use('/qr-attendance', qrAttendanceRoutes);
app.use('/student', studentRoutes);
app.use('/analytics', analyticsRoutes);
app.use('/leave', leaveRoutes);
app.use('/notifications', notificationRoutes);
app.use('/announcements', announcementRoutes);
app.use('/reports', reportRoutes);
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);

// Test console route
app.get('/test-console', (req, res) => {
    res.render('test-console');
});

// QR test simple route
app.get('/qr-test-simple', (req, res) => {
    res.render('qr-test-simple', {
        user: req.session?.user || null
    });
});

// API rate limiting
app.use('/api', apiLimiter);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

// Database connection and server start
const startServer = async () => {
    try {
        // Connect to database
        await connectDatabase();
        
        // Create indexes
        await createIndexes();
        
        // Start auto-mark absent scheduler
        startScheduler();
        
        // Start server
        app.listen(PORT, () => {
            logger.info(`🚀 Server running on port ${PORT}`);
            logger.info(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
            logger.info(`🌐 URL: ${process.env.BASE_URL || `http://localhost:${PORT}`}`);
        });
        
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGINT', () => {
    logger.info('SIGINT received. Shutting down gracefully...');
    process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

// Start the server
startServer();

module.exports = app;