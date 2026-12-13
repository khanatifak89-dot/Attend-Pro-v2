const User = require('../models/User');
const Class = require('../models/Class');
const logger = require('../utils/logger');

// Require authentication
const requireAuth = async (req, res, next) => {
    if (!req.session.userId) {
        // Check if this is an AJAX/fetch request
        const isAjax = req.xhr || 
                       req.headers.accept?.includes('application/json') ||
                       req.headers['content-type']?.includes('application/json');
        
        if (isAjax) {
            return res.status(401).json({ 
                success: false, 
                error: 'Unauthorized',
                message: 'Please login to continue' 
            });
        }
        return res.redirect('/login');
    }
    
    try {
        const user = await User.findByPk(req.session.userId);
        
        if (!user || !user.ISACTIVE) {
            req.session.destroy();
            
            // Check if AJAX request
            const isAjax = req.xhr || 
                           req.headers.accept?.includes('application/json') ||
                           req.headers['content-type']?.includes('application/json');
            
            if (isAjax) {
                return res.status(401).json({ 
                    success: false,
                    error: 'Unauthorized',
                    message: 'User account is inactive or not found' 
                });
            }
            return res.redirect('/login');
        }
        
        req.user = user;
        res.locals.user = user;
        next();
    } catch (error) {
        logger.error('Auth middleware error:', error);
        
        // Check if AJAX request
        const isAjax = req.xhr || 
                       req.headers.accept?.includes('application/json') ||
                       req.headers['content-type']?.includes('application/json');
        
        if (isAjax) {
            return res.status(500).json({ 
                success: false,
                error: 'Internal server error',
                message: 'Authentication check failed' 
            });
        }
        res.redirect('/login');
    }
};

// Require specific role
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        
        if (!roles.includes(req.user.ROLE)) {
            return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
        }
        
        next();
    };
};

// Require admin role
const requireAdmin = requireRole('admin', 'principal');

// Require teacher role (includes admin)
const requireTeacher = requireRole('admin', 'principal', 'hod', 'teacher');

// Require student role
const requireStudent = requireRole('student');

// Check if user has access to a specific class
const hasClassAccess = async (req, res, next) => {
    try {
        const classId = req.params.id || req.params.classId;
        const foundClass = await Class.findByPk(classId);
        
        if (!foundClass) {
            return res.status(404).render('error', { 
                message: 'Class not found', 
                user: req.user 
            });
        }
        
        // Admin and principal have access to all classes
        if (['admin', 'principal'].includes(req.user.ROLE)) {
            req.classDoc = foundClass;
            return next();
        }
        
        // HOD has access to classes in their department
        if (req.user.ROLE === 'hod' && req.user.DEPARTMENT === foundClass.BRANCH) {
            req.classDoc = foundClass;
            return next();
        }
        
        // Teachers have access to classes they created or are assigned to
        if (req.user.ROLE === 'teacher') {
            const teachers = foundClass.TEACHERS || [];
            const hasAccess = foundClass.CREATEDBY === req.user.USER_ID ||
                            teachers.includes(req.user.USER_ID);
            
            if (hasAccess) {
                req.classDoc = foundClass;
                return next();
            }
        }
        
        // Students have read-only access to their enrolled classes
        if (req.user.ROLE === 'student') {
            const Student = require('../models/Student');
            const enrollment = await Student.findOne({ 
                where: {
                    CLASS_ID: classId,
                    USER_ID: req.user.USER_ID
                }
            });
            
            if (enrollment) {
                req.classDoc = foundClass;
                req.studentDoc = enrollment;
                return next();
            }
        }
        
        return res.status(403).render('error', { 
            message: 'You do not have access to this class', 
            user: req.user 
        });
        
    } catch (error) {
        logger.error('Class access check error:', error);
        return res.status(500).render('error', { 
            message: 'Server error', 
            user: req.user 
        });
    }
};

// Check if user can manage a class (create, edit, delete)
const hasClassManagementAccess = async (req, res, next) => {
    try {
        const classId = req.params.id || req.params.classId;
        const foundClass = await Class.findByPk(classId);
        
        if (!foundClass) {
            return res.status(404).json({ error: 'Class not found' });
        }
        
        // Admin and principal can manage all classes
        if (['admin', 'principal'].includes(req.user.ROLE)) {
            req.classDoc = foundClass;
            return next();
        }
        
        // HOD can manage classes in their department
        if (req.user.ROLE === 'hod' && req.user.DEPARTMENT === foundClass.BRANCH) {
            req.classDoc = foundClass;
            return next();
        }
        
        // Teachers can only manage classes they created
        if (req.user.ROLE === 'teacher' && foundClass.CREATEDBY === req.user.USER_ID) {
            req.classDoc = foundClass;
            return next();
        }
        
        return res.status(403).json({ error: 'Insufficient permissions' });
        
    } catch (error) {
        logger.error('Class management access check error:', error);
        return res.status(500).json({ error: 'Server error' });
    }
};

// Make user available to all views
const userToViews = (req, res, next) => {
    res.locals.user = req.user || null;
    next();
};

module.exports = {
    requireAuth,
    requireRole,
    requireAdmin,
    requireTeacher,
    requireStudent,
    hasClassAccess,
    hasClassManagementAccess,
    userToViews
};
