const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireTeacher, requireAdmin } = require('../middleware/auth');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const User = require('../models/User');
const logger = require('../utils/logger');

// View all announcements
router.get('/', requireAuth, asyncHandler(async (req, res) => {
    let where = { IS_ACTIVE: true };
    
    // Filter by target audience
    if (req.user.ROLE === 'student') {
        where[Op.or] = [
            { TARGET_AUDIENCE: 'all' },
            { TARGET_AUDIENCE: 'students' }
        ];
    } else {
        where[Op.or] = [
            { TARGET_AUDIENCE: 'all' },
            { TARGET_AUDIENCE: 'teachers' }
        ];
    }
    
    const announcements = await Announcement.findAll({
        where,
        include: [{
            model: User,
            as: 'creator',
            attributes: ['FULLNAME']
        }],
        order: [
            ['PUBLISHED_AT', 'DESC'],
            ['createdAt', 'DESC']
        ]
    });
    
    res.render('announcements/list', {
        title: 'Announcements',
        currentPage: 'announcements',
        announcements
    });
}));

// Create announcement page
router.get('/create', requireAuth, requireTeacher, (req, res) => {
    res.render('announcements/create', {
        title: 'Create Announcement',
        currentPage: 'announcements',
        errors: null
    });
});

// Create announcement POST
router.post('/create', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { title, content, targetAudience, priority } = req.body;
    
    const announcement = await Announcement.create({
        TITLE: title,
        CONTENT: content,
        TARGET_AUDIENCE: targetAudience,
        PRIORITY: priority,
        CREATED_BY: req.user.USER_ID,
        PUBLISHED_AT: new Date()
    });
    
    // Create notifications for target users
    let targetUsers = [];
    
    if (targetAudience === 'all') {
        targetUsers = await User.findAll({ where: { ISACTIVE: true } });
    } else if (targetAudience === 'students') {
        targetUsers = await User.findAll({ where: { ROLE: 'student', ISACTIVE: true } });
    } else if (targetAudience === 'teachers') {
        targetUsers = await User.findAll({ 
            where: { 
                ROLE: { [Op.in]: ['teacher', 'hod'] }, 
                ISACTIVE: true 
            } 
        });
    }
    
    // Create notifications in bulk
    const notifications = targetUsers.map(user => ({
        USER_ID: user.USER_ID,
        TITLE: `New Announcement: ${title}`,
        MESSAGE: content.substring(0, 100) + '...',
        TYPE: priority === 'urgent' ? 'alert' : 'info',
        CATEGORY: 'announcement',
        ACTION_URL: `/announcements/${announcement.ANNOUNCEMENT_ID}`
    }));
    
    if (notifications.length > 0) {
        await Notification.bulkCreate(notifications);
    }
    
    logger.info('Announcement created:', {
        announcementId: announcement.ANNOUNCEMENT_ID,
        createdBy: req.user.USERNAME,
        targetAudience
    });
    
    res.redirect('/announcements');
}));

// View single announcement
router.get('/:id', requireAuth, asyncHandler(async (req, res) => {
    const announcement = await Announcement.findByPk(req.params.id, {
        include: [{
            model: User,
            as: 'creator',
            attributes: ['FULLNAME', 'EMAIL']
        }]
    });
    
    if (!announcement) {
        return res.status(404).render('error', {
            message: 'Announcement not found',
            user: req.user
        });
    }
    
    // Mark as read
    const readBy = announcement.READ_BY || [];
    const alreadyRead = readBy.some(r => r.userId === req.user.USER_ID);
    
    if (!alreadyRead) {
        readBy.push({
            userId: req.user.USER_ID,
            readAt: new Date()
        });
        await announcement.update({ READ_BY: readBy });
    }
    
    res.render('announcements/detail', {
        title: announcement.TITLE,
        currentPage: 'announcements',
        announcement
    });
}));

// Delete announcement
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    await Announcement.destroy({ where: { ANNOUNCEMENT_ID: req.params.id } });
    
    logger.info('Announcement deleted:', {
        announcementId: req.params.id,
        deletedBy: req.user.USERNAME
    });
    
    res.json({ success: true });
}));

module.exports = router;
