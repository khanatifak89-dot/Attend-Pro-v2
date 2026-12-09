const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth } = require('../middleware/auth');
const Notification = require('../models/Notification');

// Get all notifications for user
router.get('/', requireAuth, asyncHandler(async (req, res) => {
    const { unreadOnly } = req.query;
    
    let where = { USER_ID: req.user.USER_ID };
    if (unreadOnly === 'true') {
        where.IS_READ = false;
    }
    
    const notifications = await Notification.findAll({
        where,
        order: [['createdAt', 'DESC']],
        limit: 50
    });
    
    const unreadCount = await Notification.count({
        where: {
            USER_ID: req.user.USER_ID,
            IS_READ: false
        }
    });
    
    res.render('notifications/list', {
        title: 'Notifications',
        currentPage: 'notifications',
        notifications,
        unreadCount,
        unreadOnly: unreadOnly === 'true'
    });
}));

// Mark notification as read
router.post('/:id/read', requireAuth, asyncHandler(async (req, res) => {
    const notification = await Notification.findOne({
        where: {
            NOTIFICATION_ID: req.params.id,
            USER_ID: req.user.USER_ID
        }
    });
    
    if (!notification) {
        return res.json({ success: false, message: 'Notification not found' });
    }
    
    await notification.update({
        IS_READ: true,
        READ_AT: new Date()
    });
    
    res.json({ success: true });
}));

// Mark all as read
router.post('/mark-all-read', requireAuth, asyncHandler(async (req, res) => {
    await Notification.update(
        { IS_READ: true, READ_AT: new Date() },
        { 
            where: { 
                USER_ID: req.user.USER_ID, 
                IS_READ: false 
            } 
        }
    );
    
    res.json({ success: true });
}));

// Delete notification
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
    await Notification.destroy({
        where: {
            NOTIFICATION_ID: req.params.id,
            USER_ID: req.user.USER_ID
        }
    });
    
    res.json({ success: true });
}));

// Get unread count (API endpoint)
router.get('/unread-count', requireAuth, asyncHandler(async (req, res) => {
    const count = await Notification.count({
        where: {
            USER_ID: req.user.USER_ID,
            IS_READ: false
        }
    });
    
    res.json({ count });
}));

module.exports = router;
