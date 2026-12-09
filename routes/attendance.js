const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const QRCode = require('qrcode');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, hasClassManagementAccess } = require('../middleware/auth');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const logger = require('../utils/logger');
const { autoMarkAbsent, autoMarkAbsentForClass } = require('../utils/autoMarkAbsent');

// Generate QR code for attendance
router.get('/qr/:classId', requireAuth, hasClassManagementAccess, asyncHandler(async (req, res) => {
    const classDoc = req.classDoc;
    
    const attendanceUrl = `${process.env.BASE_URL}/attendance/mark/${classDoc.CLASS_ID}`;
    const qrCodeDataUrl = await QRCode.toDataURL(attendanceUrl, {
        errorCorrectionLevel: 'M',
        width: 300
    });
    
    res.render('attendance/qr', {
        title: 'QR Code Attendance',
        currentPage: 'attendance',
        classDetail: classDoc,
        qrCode: qrCodeDataUrl,
        attendanceUrl
    });
}));

// Mark attendance page (student scans QR)
router.get('/mark/:classId', asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const classDoc = await Class.findByPk(classId);
    
    if (!classDoc) {
        return res.status(404).render('error', {
            message: 'Class not found',
            user: req.user || null
        });
    }
    
    // Check if class is currently active
    if (!classDoc.isCurrentlyActive()) {
        const timeParts = classDoc.CLASSTIME.split(' - ');
        return res.render('error', {
            title: 'Error',
            message: `Attendance can only be marked during class time (${timeParts[0]} - ${timeParts[1]})`,
            user: req.user || null
        });
    }
    
    // If student is logged in, mark attendance automatically
    if (req.session.userId && req.session.userRole === 'student') {
        const user = req.user;
        
        // Find or create student record
        let student = await Student.findOne({ 
            where: { 
                CLASS_ID: classId, 
                USER_ID: user.USER_ID 
            } 
        });
        
        if (!student) {
            student = await Student.create({
                NAME: user.FULLNAME,
                ROLLNO: user.ROLLNO,
                EMAIL: user.EMAIL,
                CLASS_ID: classId,
                USER_ID: user.USER_ID
            });
        }
        
        // Check if already marked today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const existingAttendance = await Attendance.findOne({
            where: {
                STUDENT_ID: student.STUDENT_ID,
                CLASS_ID: classId,
                DATE: {
                    [Op.gte]: today,
                    [Op.lt]: tomorrow
                }
            }
        });
        
        if (existingAttendance) {
            return res.render('attendance/success', {
                title: 'Attendance Marked',
                currentPage: 'attendance',
                classDetail: classDoc,
                student,
                alreadyMarked: true,
                lectures: existingAttendance.LECTURES
            });
        }
        
        // Mark attendance
        const lectures = classDoc.getClassDuration();
        const newAttendance = await Attendance.create({
            STUDENT_ID: student.STUDENT_ID,
            CLASS_ID: classId,
            DATE: today,
            STATUS: 'present',
            LECTURES: lectures,
            MARKING_METHOD: 'qr',
            LOCATION: req.body.location || null,
            DEVICE_INFO: {
                userAgent: req.headers['user-agent'],
                ipAddress: req.ip
            }
        });
        
        // Update student stats
        await student.updateAttendanceStats();
        
        logger.info('Attendance marked via QR:', {
            studentId: student.STUDENT_ID,
            classId,
            lectures
        });
        
        return res.render('attendance/success', {
            title: 'Attendance Marked',
            currentPage: 'attendance',
            classDetail: classDoc,
            student,
            alreadyMarked: false,
            lectures
        });
    }
    
    // Student not logged in - show form
    res.render('attendance/mark-form', {
        title: 'Mark Attendance',
        currentPage: 'attendance',
        classDetail: classDoc
    });
}));

// Mark attendance POST (manual entry)
router.post('/mark/:classId', asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const { ROLLNO, NAME } = req.body;
    
    const classDoc = await Class.findByPk(classId);
    
    if (!classDoc) {
        return res.json({ success: false, message: 'Class not found' });
    }
    
    // Check if class is active
    if (!classDoc.isCurrentlyActive()) {
        return res.json({ success: false, message: 'Class is not currently active' });
    }
    
    // Find or create student
    let student = await Student.findOne({ 
        where: { 
            CLASS_ID: classId, 
            ROLLNO 
        } 
    });
    
    if (!student) {
        student = await Student.create({
            NAME,
            ROLLNO,
            CLASS_ID: classId
        });
    }
    
    // Check if already marked
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const existingAttendance = await Attendance.findOne({
        where: {
            STUDENT_ID: student.STUDENT_ID,
            CLASS_ID: classId,
            DATE: {
                [Op.gte]: today,
                [Op.lt]: tomorrow
            }
        }
    });
    
    if (existingAttendance) {
        return res.json({ success: false, message: 'Attendance already marked for today' });
    }
    
    // Mark attendance
    const lectures = classDoc.getClassDuration();
    await Attendance.create({
        STUDENT_ID: student.STUDENT_ID,
        CLASS_ID: classId,
        DATE: today,
        STATUS: 'present',
        LECTURES: lectures,
        MARKING_METHOD: 'qr'
    });
    
    await student.updateAttendanceStats();
    
    res.json({ success: true, lectures });
}));

// Bulk mark attendance
router.post('/bulk/:classId', requireAuth, hasClassManagementAccess, asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const { date, status, studentIds } = req.body;
    
    const classDoc = req.classDoc;
    const lectures = classDoc.getClassDuration();
    
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);
    
    // Process each student
    for (const studentId of studentIds) {
        // Check if attendance already exists
        const existing = await Attendance.findOne({
            where: {
                STUDENT_ID: studentId,
                CLASS_ID: classId,
                DATE: attendanceDate
            }
        });
        
        if (existing) {
            // Update existing
            await existing.update({
                STATUS: status,
                LECTURES: lectures,
                MARKED_BY: req.user.USER_ID,
                MARKING_METHOD: 'bulk'
            });
        } else {
            // Create new
            await Attendance.create({
                STUDENT_ID: studentId,
                CLASS_ID: classId,
                DATE: attendanceDate,
                STATUS: status,
                LECTURES: lectures,
                MARKED_BY: req.user.USER_ID,
                MARKING_METHOD: 'bulk'
            });
        }
    }
    
    // Update stats for all students
    await Promise.all(studentIds.map(async (studentId) => {
        const student = await Student.findByPk(studentId);
        if (student) await student.updateAttendanceStats();
    }));
    
    logger.info('Bulk attendance marked:', {
        classId,
        count: studentIds.length,
        markedBy: req.user.USERNAME
    });
    
    res.json({ success: true, message: `Attendance marked for ${studentIds.length} students` });
}));

// Manual mark attendance for single student
router.post('/mark', requireAuth, asyncHandler(async (req, res) => {
    const { classId, studentId, status, date } = req.body;
    
    console.log('Mark attendance request:', { classId, studentId, status, date });
    
    const classDoc = await Class.findByPk(classId);
    if (!classDoc) {
        console.error('Class not found:', classId);
        return res.status(404).json({ success: false, message: 'Class not found' });
    }
    
    const student = await Student.findByPk(studentId);
    if (!student) {
        console.error('Student not found:', studentId);
        return res.status(404).json({ success: false, message: 'Student not found' });
    }
    
    const lectures = classDoc.getClassDuration ? classDoc.getClassDuration() : 1;
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);
    
    console.log('Marking attendance:', { studentId, classId, status, date: attendanceDate, lectures });
    
    try {
        // Check if attendance already exists
        const existing = await Attendance.findOne({
            where: {
                STUDENT_ID: studentId,
                CLASS_ID: classId,
                DATE: attendanceDate
            }
        });
        
        if (existing) {
            // Update existing
            await existing.update({
                STATUS: status,
                LECTURES: lectures,
                MARKED_BY: req.user.USER_ID,
                MARKING_METHOD: 'manual'
            });
            console.log('Updated existing attendance:', existing.ATTENDANCE_ID);
        } else {
            // Create new
            const newAttendance = await Attendance.create({
                STUDENT_ID: studentId,
                CLASS_ID: classId,
                DATE: attendanceDate,
                STATUS: status,
                LECTURES: lectures,
                MARKED_BY: req.user.USER_ID,
                MARKING_METHOD: 'manual'
            });
            console.log('Created new attendance:', newAttendance.ATTENDANCE_ID);
        }
        
        // Update student stats
        await student.updateAttendanceStats();
        
        logger.info('Manual attendance marked:', {
            studentId,
            classId,
            status,
            markedBy: req.user.USERNAME
        });
        
        res.json({ success: true, message: `Attendance marked as ${status}` });
    } catch (error) {
        console.error('Error marking attendance:', error);
        logger.error('Error marking attendance:', error);
        res.status(500).json({ success: false, message: 'Failed to mark attendance: ' + error.message });
    }
}));

// Auto-mark absent for all classes (admin/teacher endpoint)
router.post('/auto-mark-absent', requireAuth, asyncHandler(async (req, res) => {
    const { date } = req.body;
    
    try {
        const result = await autoMarkAbsent(date);
        res.json(result);
    } catch (error) {
        logger.error('Auto-mark absent endpoint failed:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to auto-mark absent: ' + error.message 
        });
    }
}));

// Auto-mark absent for specific class
router.post('/auto-mark-absent/:classId', requireAuth, hasClassManagementAccess, asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const { date } = req.body;
    
    try {
        const result = await autoMarkAbsentForClass(classId, date);
        res.json(result);
    } catch (error) {
        logger.error('Auto-mark absent for class failed:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to auto-mark absent: ' + error.message 
        });
    }
}));

module.exports = router;
