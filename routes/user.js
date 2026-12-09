const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const User = require('../models/User');
const logger = require('../utils/logger');

// Get all users (Admin only)
router.get('/', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    const { search, role } = req.query;
    
    let where = {};
    
    // Search filter
    if (search) {
        where[Op.or] = [
            { USERNAME: { [Op.like]: `%${search}%` } },
            { EMAIL: { [Op.like]: `%${search}%` } },
            { FULLNAME: { [Op.like]: `%${search}%` } }
        ];
    }
    
    // Role filter
    if (role) {
        where.ROLE = role;
    }
    
    const users = await User.findAll({
        where,
        attributes: ['USER_ID', 'USERNAME', 'EMAIL', 'FULLNAME', 'ROLE', 'DEPARTMENT', 'ISACTIVE', 'createdAt'],
        order: [['createdAt', 'DESC']]
    });
    
    res.render('user/list', {
        title: 'Manage Users',
        currentPage: 'users',
        users,
        filters: { search, role }
    });
}));

// Create user page
router.get('/create', requireAuth, requireAdmin, (req, res) => {
    res.render('user/create', {
        title: 'Create User',
        currentPage: 'users',
        errors: null,
        formData: {}
    });
});

// Create user POST
router.post('/create', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    const { USERNAME, EMAIL, PASSWORD, FULLNAME, ROLE, DEPARTMENT } = req.body;
    
    // Check if username already exists
    const existingUser = await User.findOne({ where: { USERNAME } });
    if (existingUser) {
        return res.render('user/create', {
            title: 'Create User',
            currentPage: 'users',
            errors: [{ msg: 'Username already exists' }],
            formData: req.body
        });
    }
    
    // Check if email already exists
    if (EMAIL) {
        const existingEmail = await User.findOne({ where: { EMAIL } });
        if (existingEmail) {
            return res.render('user/create', {
                title: 'Create User',
                currentPage: 'users',
                errors: [{ msg: 'Email already exists' }],
                formData: req.body
            });
        }
    }
    
    const newUser = await User.create({
        USERNAME,
        EMAIL,
        PASSWORD, // Will be hashed by the model
        FULLNAME,
        ROLE,
        DEPARTMENT: DEPARTMENT || null,
        ISACTIVE: true
    });
    
    logger.info('User created:', {
        userId: newUser.USER_ID,
        username: newUser.USERNAME,
        createdBy: req.user.USERNAME
    });
    
    res.redirect('/user');
}));

// Toggle user active status
router.post('/:id/toggle-status', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    const user = await User.findByPk(req.params.id);
    
    if (!user) {
        return res.json({ success: false, message: 'User not found' });
    }
    
    // Prevent deactivating yourself
    if (user.USER_ID === req.user.USER_ID) {
        return res.json({ success: false, message: 'Cannot deactivate your own account' });
    }
    
    await user.update({ ISACTIVE: !user.ISACTIVE });
    
    logger.info('User status toggled:', {
        userId: user.USER_ID,
        username: user.USERNAME,
        newStatus: user.ISACTIVE,
        changedBy: req.user.USERNAME
    });
    
    res.json({ success: true, isActive: user.ISACTIVE });
}));

// Delete user
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
    const user = await User.findByPk(req.params.id);
    
    if (!user) {
        return res.json({ success: false, message: 'User not found' });
    }
    
    // Prevent deleting yourself
    if (user.USER_ID === req.user.USER_ID) {
        return res.json({ success: false, message: 'Cannot delete your own account' });
    }
    
    await user.destroy();
    
    logger.info('User deleted:', {
        userId: user.USER_ID,
        username: user.USERNAME,
        deletedBy: req.user.USERNAME
    });
    
    res.json({ success: true, message: 'User deleted successfully' });
}));

module.exports = router;
