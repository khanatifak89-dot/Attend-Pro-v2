const express = require('express');
const router = express.Router();
const { Op, fn, col, where: sequelizeWhere } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireTeacher, hasClassAccess, hasClassManagementAccess } = require('../middleware/auth');
const { validateClass } = require('../middleware/validation');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const logger = require('../utils/logger');

// List all classes
router.get('/', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { search, branch, year } = req.query;
    
    let where = {};
    
    // Search filter
    if (search) {
        where[Op.or] = [
            { CLASSNAME: { [Op.like]: `%${search}%` } },
            { SUBJECT: { [Op.like]: `%${search}%` } },
            { CLASSCODE: { [Op.like]: `%${search}%` } }
        ];
    }
    
    // Branch filter
    if (branch) {
        where.BRANCH = branch;
    }
    
    // Year filter
    if (year) {
        where.YEAR = year;
    }
    
    // Role-based filtering
    if (req.user.ROLE === 'teacher') {
        where[Op.or] = [
            { CREATEDBY: req.user.USER_ID },
            sequelizeWhere(
                fn('JSON_CONTAINS', col('TEACHERS'), JSON.stringify([req.user.USER_ID])),
                1
            )
        ];
    } else if (req.user.ROLE === 'hod') {
        where.BRANCH = req.user.DEPARTMENT;
    }
    
    const classes = await Class.findAll({
        where,
        include: [{
            model: User,
            as: 'creator',
            attributes: ['FULLNAME', 'EMAIL']
        }],
        order: [['createdAt', 'DESC']]
    });
    
    // Add student count to each class
    const classesWithCount = await Promise.all(classes.map(async (cls) => {
        const studentCount = await Student.count({ where: { CLASS_ID: cls.CLASS_ID } });
        return {
            ...cls.toJSON(),
            studentCount
        };
    }));
    
    res.render('class/list', {
        title: 'My Classes',
        currentPage: 'classes',
        classes: classesWithCount,
        filters: { search, branch, year }
    });
}));

// Create class page
router.get('/create', requireAuth, requireTeacher, (req, res) => {
    res.render('class/create', {
        title: 'Create Class',
        currentPage: 'create-class',
        errors: null,
        formData: {}
    });
});

// Create class POST
router.post('/create', requireAuth, requireTeacher, validateClass, asyncHandler(async (req, res) => {
    const { CLASSNAME, SUBJECT, BRANCH, YEAR, SEMESTER, CLASSTIME_FROM, CLASSTIME_TO, ROOMNO, DESCRIPTION, DAYS } = req.body;
    
    // Check for validation errors
    if (req.validationErrors) {
        return res.render('class/create', {
            title: 'Create Class',
            currentPage: 'create-class',
            errors: req.validationErrors,
            formData: req.body
        });
    }
    
    // Combine time
    const CLASSTIME = `${CLASSTIME_FROM} - ${CLASSTIME_TO}`;
    
    // Generate unique class code
    const generateClassCode = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    };
    
    const newClass = await Class.create({
        CLASSNAME,
        CLASSCODE: generateClassCode(),
        SUBJECT,
        BRANCH,
        YEAR,
        SEMESTER: SEMESTER || null,
        CLASSTIME,
        DAYS: Array.isArray(DAYS) ? DAYS : (DAYS ? [DAYS] : []),
        ROOMNO,
        DESCRIPTION,
        CREATEDBY: req.user.USER_ID,
        TEACHERS: [req.user.USER_ID]
    });
    
    logger.info('Class created:', {
        classId: newClass.CLASS_ID,
        className: newClass.CLASSNAME,
        createdBy: req.user.USERNAME
    });
    
    res.redirect(`/class/${newClass.CLASS_ID}`);
}));

// View class details
router.get('/:id', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const classDoc = req.classDoc;
    
    // Get students
    const students = await Student.findAll({ 
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [['ROLLNO', 'ASC']]
    });
    
    // Get today's attendance (use local date string)
    const targetDate = new Date();
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const todayString = `${year}-${month}-${day}`;
    
    const todayAttendance = await Attendance.findAll({
        where: {
            CLASS_ID: classDoc.CLASS_ID,
            DATE: todayString  // Direct string comparison with DATEONLY field
        },
        include: [{
            model: Student,
            as: 'student'
        }]
    });
    
    res.render('class/detail', {
        title: classDoc.CLASSNAME,
        currentPage: 'classes',
        classDetail: classDoc,
        students,
        todayAttendance
    });
}));

// Delete class
router.delete('/:id', requireAuth, hasClassManagementAccess, asyncHandler(async (req, res) => {
    const classDoc = req.classDoc;
    
    // Delete related data
    await Student.destroy({ where: { CLASS_ID: classDoc.CLASS_ID } });
    await Attendance.destroy({ where: { CLASS_ID: classDoc.CLASS_ID } });
    
    // Delete class
    await classDoc.destroy();
    
    logger.info('Class deleted:', {
        classId: classDoc.CLASS_ID,
        className: classDoc.CLASSNAME,
        deletedBy: req.user.USERNAME
    });
    
    res.json({ success: true, message: 'Class deleted successfully' });
}));

module.exports = router;
