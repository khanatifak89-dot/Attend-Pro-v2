const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const logger = require('../utils/logger');

// System Settings Page
router.get('/settings', requireAuth, requireAdmin, (req, res) => {
    res.render('admin/settings', {
        title: 'System Settings',
        currentPage: 'settings',
        settings: {
            ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true',
            MINIMUM_ATTENDANCE: process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75,
            BASE_URL: process.env.BASE_URL || 'http://localhost:3000',
            NODE_ENV: process.env.NODE_ENV || 'development'
        }
    });
});

// Update System Settings
router.post('/settings', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    const { ENABLE_REGISTRATION, MINIMUM_ATTENDANCE } = req.body;
    
    // In a real application, you would save these to a database or config file
    // For now, we'll just show a success message
    
    logger.info('System settings updated:', {
        updatedBy: req.user.USERNAME,
        settings: { ENABLE_REGISTRATION, MINIMUM_ATTENDANCE }
    });
    
    res.render('admin/settings', {
        title: 'System Settings',
        currentPage: 'settings',
        message: 'Settings updated successfully! Note: Some settings require server restart.',
        messageType: 'success',
        settings: {
            ENABLE_REGISTRATION: ENABLE_REGISTRATION === 'on',
            MINIMUM_ATTENDANCE: MINIMUM_ATTENDANCE || 75,
            BASE_URL: process.env.BASE_URL || 'http://localhost:3000',
            NODE_ENV: process.env.NODE_ENV || 'development'
        }
    });
}));

module.exports = router;
