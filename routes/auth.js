const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateRegistration, validateLogin } = require('../middleware/validation');
const { loginLimiter, registrationLimiter } = require('../middleware/security');
const upload = require('../middleware/upload');
const User = require('../models/User');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs');

// Home page
router.get('/', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('index', { user: null });
});

// Login page
router.get('/login', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    res.render('login', { 
        message: null, 
        messageType: null,
        errors: null,
        config: {
            ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
        }
    });
});

// Login POST
router.post('/login', loginLimiter, validateLogin, asyncHandler(async (req, res) => {
    const { username, password, rememberMe } = req.body;
    
    // Check for validation errors
    if (req.validationErrors) {
        return res.render('login', {
            message: req.validationErrors[0].msg,
            messageType: 'error',
            errors: req.validationErrors,
            config: {
                ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
            }
        });
    }
    
    // Find user
    const user = await User.findOne({
        where: {
            [Op.or]: [
                { USERNAME: username },
                { EMAIL: username }
            ]
        }
    });
    
    if (!user) {
        return res.render('login', {
            message: 'Invalid username/email or password',
            messageType: 'error',
            errors: null,
            config: {
                ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
            }
        });
    }
    
    // Check if account is locked
    if (user.isLocked()) {
        return res.render('login', {
            message: 'Account is locked due to too many failed login attempts. Please try again later.',
            messageType: 'error',
            errors: null,
            config: {
                ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
            }
        });
    }
    
    // Check if account is active
    if (!user.ISACTIVE) {
        return res.render('login', {
            message: 'Your account has been deactivated. Please contact administrator.',
            messageType: 'error',
            errors: null,
            config: {
                ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
            }
        });
    }
    
    // Verify password
    const isValidPassword = await user.comparePassword(password);
    
    if (!isValidPassword) {
        await user.incrementLoginAttempts();
        return res.render('login', {
            message: 'Invalid username/email or password',
            messageType: 'error',
            errors: null,
            config: {
                ENABLE_REGISTRATION: process.env.ENABLE_REGISTRATION === 'true'
            }
        });
    }
    
    // Reset login attempts on successful login
    await user.resetLoginAttempts();
    
    // Update last login
    user.LASTLOGIN = new Date();
    await user.save();
    
    // Set session
    req.session.userId = user.USER_ID;
    req.session.userRole = user.ROLE;
    
    // Remember me - set cookie expiry
    if (rememberMe) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
    } else {
        req.session.cookie.maxAge = 24 * 60 * 60 * 1000; // 1 day (browser session)
    }
    
    logger.info('User logged in:', { userId: user.USER_ID, username: user.USERNAME, role: user.ROLE });
    
    res.redirect('/dashboard');
}));

// Register page
router.get('/register', (req, res) => {
    if (process.env.ENABLE_REGISTRATION !== 'true') {
        return res.status(404).render('error', {
            message: 'Registration is currently disabled',
            user: null
        });
    }
    
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    
    res.render('register', { 
        message: null, 
        messageType: null,
        errors: null 
    });
});

// Register POST
router.post('/register', registrationLimiter, validateRegistration, asyncHandler(async (req, res) => {
    if (process.env.ENABLE_REGISTRATION !== 'true') {
        return res.status(403).json({ error: 'Registration is disabled' });
    }
    
    const { USERNAME, EMAIL, PASSWORD, FULLNAME, ROLE } = req.body;
    
    // Check for validation errors
    if (req.validationErrors) {
        return res.render('register', {
            message: req.validationErrors[0].msg,
            messageType: 'error',
            errors: req.validationErrors
        });
    }
    
    // Check if user exists
    const existingUser = await User.findOne({
        where: {
            [Op.or]: [
                { USERNAME },
                { EMAIL }
            ]
        }
    });
    
    if (existingUser) {
        return res.render('register', {
            message: 'Username or email already exists',
            messageType: 'error',
            errors: null
        });
    }
    
    // Create user
    const newUser = await User.create({
        USERNAME,
        EMAIL,
        PASSWORD,
        FULLNAME,
        ROLE: ROLE || 'teacher'
    });
    
    logger.info('New user registered:', { userId: newUser.USER_ID, username: newUser.USERNAME, role: newUser.ROLE });
    
    res.render('login', {
        message: 'Registration successful! Please login.',
        messageType: 'success',
        errors: null
    });
}));

// Logout
router.get('/logout', (req, res) => {
    const userId = req.session.userId;
    req.session.destroy((err) => {
        if (err) {
            logger.error('Logout error:', err);
        }
        logger.info('User logged out:', { userId });
        res.redirect('/login');
    });
});

// Profile page
router.get('/profile', asyncHandler(async (req, res) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    
    const user = await User.findByPk(req.session.userId);
    res.render('profile', {
        title: 'My Profile',
        currentPage: 'profile',
        user
    });
}));

// Update profile photo
router.post('/profile/upload-photo', (req, res, next) => {
    upload.single('avatar')(req, res, async (err) => {
        if (err) {
            logger.error('Multer error:', err);
            return res.status(400).json({ 
                success: false, 
                message: err.message || 'File upload error' 
            });
        }
        
        if (!req.session.userId) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }
        
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }
        
        try {
            const user = await User.findByPk(req.session.userId);
            
            if (!user) {
                return res.status(404).json({ success: false, message: 'User not found' });
            }
            
            // Delete old avatar if exists
            if (user.PROFILE_PICTURE) {
                const oldPath = path.join(__dirname, '../public', user.PROFILE_PICTURE);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            
            // Save new avatar path
            const avatarPath = `/uploads/avatars/${req.file.filename}`;
            await user.update({ PROFILE_PICTURE: avatarPath });
            
            logger.info('Profile photo updated:', { userId: user.USER_ID, path: avatarPath });
            
            res.json({
                success: true,
                message: 'Profile photo updated successfully',
                avatarUrl: avatarPath
            });
        } catch (error) {
            logger.error('Profile photo upload error:', error);
            
            // Delete uploaded file if database update fails
            if (req.file) {
                const filePath = path.join(__dirname, '../public/uploads/avatars', req.file.filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            
            res.status(500).json({
                success: false,
                message: 'Failed to update profile photo: ' + error.message
            });
        }
    });
});

// Delete profile photo
router.delete('/profile/delete-photo', asyncHandler(async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    
    try {
        const user = await User.findByPk(req.session.userId);
        
        if (user.PROFILE_PICTURE) {
            const filePath = path.join(__dirname, '../public', user.PROFILE_PICTURE);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
            
            await user.update({ PROFILE_PICTURE: null });
            
            logger.info('Profile photo deleted:', { userId: user.USER_ID });
        }
        
        res.json({
            success: true,
            message: 'Profile photo deleted successfully'
        });
    } catch (error) {
        logger.error('Profile photo delete error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete profile photo'
        });
    }
}));

// Settings page
router.get('/settings', asyncHandler(async (req, res) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    
    const user = await User.findByPk(req.session.userId);
    res.render('settings', {
        title: 'Settings',
        currentPage: 'settings',
        user
    });
}));

module.exports = router;
