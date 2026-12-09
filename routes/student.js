const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireStudent, requireTeacher } = require('../middleware/auth');
const { validateStudent } = require('../middleware/validation');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const LeaveRequest = require('../models/LeaveRequest');
const logger = require('../utils/logger');

// Student portal (for logged-in students)
router.get('/portal', requireAuth, requireStudent, asyncHandler(async (req, res) => {
    // Get student's enrolled classes
    const enrolledClasses = await Student.findAll({ 
        where: { USER_ID: req.user.USER_ID },
        include: [{
            model: Class,
            as: 'class'
        }]
    });
    
    // Get attendance statistics for each class
    const classStats = await Promise.all(enrolledClasses.map(async (enrollment) => {
        await enrollment.updateAttendanceStats();
        
        return {
            class: enrollment.class,
            student: enrollment,
            stats: enrollment.STATS
        };
    }));
    
    // Get pending leave requests
    const pendingLeaves = await LeaveRequest.findAll({
        where: {
            STUDENT_ID: { [Op.in]: enrolledClasses.map(e => e.STUDENT_ID) },
            STATUS: 'pending'
        },
        include: [{
            model: Class,
            as: 'class'
        }]
    });
    
    res.render('student/portal', {
        title: 'Student Portal',
        currentPage: 'portal',
        classStats,
        pendingLeaves,
        minimumAttendance: process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75
    });
}));

// Add student to class
router.post('/add/:classId', requireAuth, requireTeacher, validateStudent, asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const { NAME, ROLLNO, EMAIL, PHONE } = req.body;
    
    logger.info('Add student request received:', {
        classId,
        body: req.body,
        user: req.user.USERNAME
    });
    
    // Check for validation errors
    if (req.validationErrors) {
        logger.error('Validation errors:', req.validationErrors);
        return res.json({
            success: false,
            message: req.validationErrors[0].msg
        });
    }
    
    // Verify class exists
    const classDoc = await Class.findByPk(classId);
    if (!classDoc) {
        logger.error('Class not found:', classId);
        return res.json({
            success: false,
            message: 'Class not found'
        });
    }
    
    // Check if student already exists
    const existing = await Student.findOne({ 
        where: { 
            CLASS_ID: classId, 
            ROLLNO 
        } 
    });
    
    if (existing) {
        logger.warn('Student already exists:', { classId, ROLLNO });
        return res.json({
            success: false,
            message: 'Student with this roll number already exists in this class'
        });
    }
    
    try {
        const newStudent = await Student.create({
            NAME,
            ROLLNO,
            EMAIL: EMAIL || null,
            PHONE: PHONE || null,
            CLASS_ID: classId,
            STATS: {
                totalClasses: 0,
                classesAttended: 0,
                attendancePercentage: 0,
                lastAttendance: null,
                consecutiveAbsences: 0,
                lastUpdated: new Date()
            }
        });
        
        logger.info('Student added successfully:', {
            studentId: newStudent.STUDENT_ID,
            classId,
            addedBy: req.user.USERNAME
        });
        
        res.json({
            success: true,
            student: newStudent
        });
    } catch (error) {
        logger.error('Error creating student:', error);
        res.json({
            success: false,
            message: 'Database error: ' + error.message
        });
    }
}));

// Delete student
router.delete('/:studentId', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { studentId } = req.params;
    
    const student = await Student.findByPk(studentId);
    if (!student) {
        return res.json({ success: false, message: 'Student not found' });
    }
    
    // Delete student and related attendance
    await Student.destroy({ where: { STUDENT_ID: studentId } });
    await Attendance.destroy({ where: { STUDENT_ID: studentId } });
    
    logger.info('Student deleted:', {
        studentId,
        deletedBy: req.user.USERNAME
    });
    
    res.json({ success: true, message: 'Student deleted successfully' });
}));

// Get student attendance details
router.get('/:studentId/attendance', requireAuth, asyncHandler(async (req, res) => {
    const { studentId } = req.params;
    const { startDate, endDate } = req.query;
    
    const student = await Student.findByPk(studentId, {
        include: [{
            model: Class,
            as: 'class'
        }]
    });
    
    if (!student) {
        return res.status(404).json({ error: 'Student not found' });
    }
    
    let where = { STUDENT_ID: studentId };
    
    if (startDate && endDate) {
        where.DATE = {
            [Op.gte]: new Date(startDate),
            [Op.lte]: new Date(endDate)
        };
    }
    
    const attendanceRecords = await Attendance.findAll({ 
        where,
        order: [['DATE', 'DESC']]
    });
    
    res.json({
        student,
        attendance: attendanceRecords,
        stats: student.STATS
    });
}));

// Send notification to student about low attendance
router.post('/:studentId/notify', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { studentId } = req.params;
    const { type, message } = req.body;
    
    logger.info('Notify endpoint called:', { studentId, type, user: req.user.USERNAME });
    
    try {
        const student = await Student.findByPk(studentId, {
            include: [{
                model: Class,
                as: 'class'
            }]
        });
        
        if (!student) {
            logger.warn('Student not found:', studentId);
            return res.status(404).json({ success: false, message: 'Student not found' });
        }
        
        logger.info('Student found:', { 
            studentId, 
            name: student.NAME, 
            hasUserId: !!student.USER_ID 
        });
        
        // If student has a USER_ID, create a notification
        if (student.USER_ID) {
            const Notification = require('../models/Notification');
            
            const notification = await Notification.create({
                USER_ID: student.USER_ID,
                TITLE: type === 'attendance_warning' ? 'Attendance Warning' : 'Notification',
                MESSAGE: message || `Your attendance in ${student.class?.CLASSNAME || 'class'} is below the required threshold. Please improve your attendance.`,
                TYPE: type === 'attendance_warning' ? 'warning' : 'info',
                CATEGORY: 'attendance',
                ACTION_URL: '/student/portal',
                ACTION_TEXT: 'View Details',
                IS_READ: false
            });
            
            logger.info('Notification created:', {
                notificationId: notification.NOTIFICATION_ID,
                studentId,
                userId: student.USER_ID,
                type,
                sentBy: req.user.USERNAME
            });
            
            return res.json({ 
                success: true, 
                message: 'Notification sent successfully to ' + student.NAME
            });
        } else {
            // Student doesn't have a user account
            logger.warn('Cannot send notification - student has no user account:', {
                studentId,
                studentName: student.NAME,
                sentBy: req.user.USERNAME
            });
            
            return res.json({ 
                success: false, 
                message: `${student.NAME} does not have a user account. Notification cannot be sent.` 
            });
        }
    } catch (error) {
        logger.error('Error sending notification:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Server error: ' + error.message 
        });
    }
}));

module.exports = router;
