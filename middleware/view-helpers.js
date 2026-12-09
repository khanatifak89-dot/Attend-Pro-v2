// Middleware to provide common variables to all views
const Notification = require('../models/Notification');

const viewHelpers = async (req, res, next) => {
    // Make user available to all views
    res.locals.user = req.user || null;
    
    // Get unread notifications count if user is logged in
    if (req.user) {
        try {
            res.locals.unreadNotifications = await Notification.count({
                where: {
                    USER_ID: req.user.USER_ID,
                    IS_READ: false
                }
            });
        } catch (error) {
            res.locals.unreadNotifications = 0;
        }
    } else {
        res.locals.unreadNotifications = 0;
    }
    
    // Default title (can be overridden in routes)
    res.locals.title = res.locals.title || 'Dashboard';
    
    // Current page (can be overridden in routes)
    res.locals.currentPage = res.locals.currentPage || '';
    
    // Helper functions
    res.locals.formatDate = (date) => {
        if (!date) return '';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };
    
    res.locals.formatTime = (date) => {
        if (!date) return '';
        return new Date(date).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };
    
    res.locals.formatDateTime = (date) => {
        if (!date) return '';
        return new Date(date).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };
    
    res.locals.truncate = (str, length = 100) => {
        if (!str) return '';
        return str.length > length ? str.substring(0, length) + '...' : str;
    };
    
    res.locals.capitalize = (str) => {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    };
    
    next();
};

module.exports = viewHelpers;
