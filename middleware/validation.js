const { body, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        req.validationErrors = errors.array();
        return next();
    }
    next();
};

// User registration validation
const validateRegistration = [
    body('USERNAME')
        .trim()
        .isLength({ min: 3, max: 30 })
        .withMessage('Username must be 3-30 characters')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username can only contain letters, numbers, and underscores'),
    
    body('EMAIL')
        .trim()
        .isEmail()
        .normalizeEmail()
        .withMessage('Invalid email address'),
    
    body('PASSWORD')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters'),
    
    body('FULLNAME')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be 2-100 characters'),
    
    handleValidationErrors
];

// Login validation
const validateLogin = [
    body('username')
        .trim()
        .notEmpty()
        .withMessage('Username/Email is required'),
    
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    
    handleValidationErrors
];

// Class creation validation
const validateClass = [
    body('CLASSNAME')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Class name must be 2-100 characters'),
    
    body('SUBJECT')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Subject must be 2-100 characters'),
    
    body('BRANCH')
        .trim()
        .notEmpty()
        .withMessage('Branch is required'),
    
    body('YEAR')
        .trim()
        .notEmpty()
        .withMessage('Year is required'),
    
    body('CLASSTIME_FROM')
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Invalid start time format (HH:MM)'),
    
    body('CLASSTIME_TO')
        .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .withMessage('Invalid end time format (HH:MM)'),
    
    handleValidationErrors
];

// Student validation
const validateStudent = [
    body('NAME')
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage('Student name must be 2-100 characters'),
    
    body('ROLLNO')
        .trim()
        .notEmpty()
        .withMessage('Roll number is required'),
    
    handleValidationErrors
];

// Leave request validation
const validateLeaveRequest = [
    body('startDate')
        .isISO8601()
        .withMessage('Invalid start date'),
    
    body('endDate')
        .isISO8601()
        .withMessage('Invalid end date')
        .custom((endDate, { req }) => {
            if (new Date(endDate) < new Date(req.body.startDate)) {
                throw new Error('End date must be after start date');
            }
            return true;
        }),
    
    body('reason')
        .trim()
        .isLength({ min: 10, max: 500 })
        .withMessage('Reason must be 10-500 characters'),
    
    handleValidationErrors
];

// Sanitize inputs
const sanitizeInputs = (req, res, next) => {
    if (req.body) {
        Object.keys(req.body).forEach(key => {
            if (typeof req.body[key] === 'string') {
                req.body[key] = req.body[key].trim();
            }
        });
    }
    next();
};

module.exports = {
    validateRegistration,
    validateLogin,
    validateClass,
    validateStudent,
    validateLeaveRequest,
    sanitizeInputs,
    handleValidationErrors
};
