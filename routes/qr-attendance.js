/**
 * qr-attendance.js - Rotating QR Code Attendance Routes
 * 
 * Endpoints:
 * - POST /qr-attendance/session/start - Start new QR session (teacher)
 * - GET  /qr-attendance/session/:sessionId/token - Get current token (teacher device)
 * - POST /qr-attendance/session/:sessionId/end - End session (teacher)
 * - POST /qr-attendance/scan - Scan QR and mark attendance (student)
 * - GET  /qr-attendance/qr/:sessionId - Display QR page (teacher)
 */

const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const QRCode = require('qrcode');
const { requireAuth, hasClassManagementAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sliceIndex, makeToken, verifyToken } = require('../utils/tokens');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const logger = require('../utils/logger');

// ==========================================
// TEACHER ROUTES
// ==========================================

/**
 * POST /qr-attendance/session/start
 * Start a new QR attendance session
 */
router.post('/session/start', requireAuth, asyncHandler(async (req, res) => {
    const { classId, duration } = req.body;
    
    // Validate input
    if (!classId) {
        return res.status(400).json({ 
            success: false, 
            message: 'Class ID is required' 
        });
    }
    
    // Check if user has access to this class
    const classDoc = await Class.findByPk(classId);
    if (!classDoc) {
        return res.status(404).json({ 
            success: false, 
            message: 'Class not found' 
        });
    }
    
    // Check if user is teacher/admin
    const userId = req.user.USER_ID;
    const userRole = req.user.ROLE;
    
    if (userRole !== 'admin' && userRole !== 'teacher' && classDoc.CREATEDBY !== userId) {
        return res.status(403).json({ 
            success: false, 
            message: 'You do not have permission to start attendance for this class' 
        });
    }
    
    // Check if there's already an active session for this class
    const existingSession = await AttendanceSession.findOne({
        where: {
            CLASS_ID: classId,
            IS_ACTIVE: true,
            EXPIRES_AT: { [Op.gt]: new Date() }
        }
    });
    
    if (existingSession) {
        // Auto-end the old session and start new one
        logger.warn('Active session exists, auto-ending it', {
            oldSessionId: existingSession.SESSION_ID,
            newStartedBy: userId
        });
        
        await existingSession.endSession();
        
        // Log this event
        logger.info('Old session auto-ended, starting new session', {
            oldSessionId: existingSession.SESSION_ID,
            classId
        });
    }
    
    // Create new session
    const sessionDuration = duration || 60; // Default 60 minutes
    const expiresAt = new Date(Date.now() + sessionDuration * 60 * 1000);
    
    const session = await AttendanceSession.create({
        CLASS_ID: classId,
        STARTED_BY: userId,
        SECRET: AttendanceSession.generateSecret(),
        EXPIRES_AT: expiresAt,
        QR_ROTATION_SECONDS: 10,
        DRIFT_SLICES: 1
    });
    
    logger.info('QR attendance session started', {
        sessionId: session.SESSION_ID,
        classId,
        startedBy: userId,
        expiresAt
    });
    
    res.json({
        success: true,
        message: 'Session started successfully',
        session: {
            sessionId: session.SESSION_ID,
            classId: session.CLASS_ID,
            expiresAt: session.EXPIRES_AT,
            rotationSeconds: session.QR_ROTATION_SECONDS
        }
    });
}));

/**
 * GET /qr-attendance/session/:sessionId/token
 * Get current rotating token (called by teacher device every N seconds)
 */
router.get('/session/:sessionId/token', requireAuth, asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    
    // Debug logging
    logger.info('Token request received', {
        sessionId,
        userId: req.user?.USER_ID,
        userRole: req.user?.ROLE,
        hasSession: !!req.session,
        cookies: Object.keys(req.cookies || {})
    });
    
    // Find session
    const session = await AttendanceSession.findByPk(sessionId);
    
    if (!session) {
        logger.warn('Session not found', { sessionId });
        return res.status(404).json({ 
            success: false, 
            message: 'Session not found' 
        });
    }
    
    // Check if session is active
    if (!session.isActive()) {
        logger.warn('Session inactive', { sessionId, isActive: session.IS_ACTIVE, expiresAt: session.EXPIRES_AT });
        return res.status(400).json({ 
            success: false, 
            message: 'Session has expired or ended' 
        });
    }
    
    // Check access (only teacher who started or admin)
    if (req.user.ROLE !== 'admin' && session.STARTED_BY !== req.user.USER_ID) {
        logger.warn('Access denied to token', {
            sessionId,
            userId: req.user.USER_ID,
            startedBy: session.STARTED_BY
        });
        return res.status(403).json({ 
            success: false, 
            message: 'Access denied' 
        });
    }
    
    // Generate current token
    const nowMs = Date.now();
    const slice = sliceIndex(nowMs);
    const token = makeToken(session.SECRET, session.CLASS_ID, slice);
    
    // Generate QR code on server
    const qrData = JSON.stringify({
        sessionId: session.SESSION_ID,
        token: token,
        timestamp: nowMs
    });
    
    let qrCodeDataUrl = null;
    try {
        qrCodeDataUrl = await QRCode.toDataURL(qrData, {
            errorCorrectionLevel: 'M',
            width: 350,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });
    } catch (error) {
        logger.error('Error generating QR code on server:', error);
    }
    
    logger.info('Token generated successfully', { sessionId, slice });
    
    res.json({
        success: true,
        token,
        qrCodeDataUrl,
        slice,
        timestamp: nowMs,
        expiresAt: session.EXPIRES_AT,
        rotationSeconds: session.QR_ROTATION_SECONDS
    });
}));

/**
 * POST /qr-attendance/session/:sessionId/end
 * End an active session
 */
router.post('/session/:sessionId/end', asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { autoClose } = req.body;
    
    logger.info('Session end request received', {
        sessionId,
        autoClose: !!autoClose,
        hasAuth: !!req.session?.userId,
        body: req.body
    });
    
    const session = await AttendanceSession.findByPk(sessionId);
    
    if (!session) {
        logger.warn('Session not found for end request', { sessionId });
        return res.status(404).json({ 
            success: false, 
            message: 'Session not found' 
        });
    }
    
    // For manual close, check authentication and access
    if (!autoClose) {
        // Require auth for manual close
        if (!req.session?.userId) {
            logger.warn('Unauthorized end session attempt', { sessionId });
            return res.status(401).json({ 
                success: false, 
                message: 'Unauthorized' 
            });
        }
        
        const User = require('../models/User');
        const user = await User.findByPk(req.session.userId);
        
        if (!user) {
            return res.status(401).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Check access
        if (user.ROLE !== 'admin' && session.STARTED_BY !== user.USER_ID) {
            return res.status(403).json({ 
                success: false, 
                message: 'Access denied' 
            });
        }
    }
    
    await session.endSession();
    
    logger.info('QR attendance session ended', {
        sessionId: session.SESSION_ID,
        endedBy: autoClose ? 'auto-close' : req.session?.userId,
        autoClose: !!autoClose,
        totalScans: session.TOTAL_SCANS,
        successfulScans: session.SUCCESSFUL_SCANS
    });
    
    res.json({
        success: true,
        message: 'Session ended successfully',
        statistics: {
            totalScans: session.TOTAL_SCANS,
            successfulScans: session.SUCCESSFUL_SCANS,
            failedScans: session.FAILED_SCANS
        }
    });
}));

/**
 * GET /qr-attendance/qr/:sessionId
 * Display rotating QR code page (teacher view)
 */
router.get('/qr/:sessionId', requireAuth, asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    
    const session = await AttendanceSession.findByPk(sessionId, {
        include: [
            { model: Class, as: 'class' }
        ]
    });
    
    if (!session) {
        return res.status(404).render('error', {
            message: 'Session not found',
            user: req.user
        });
    }
    
    if (!session.isActive()) {
        return res.status(400).render('error', {
            message: 'Session has expired or ended',
            user: req.user
        });
    }
    
    // Check access
    if (req.user.ROLE !== 'admin' && session.STARTED_BY !== req.user.USER_ID) {
        return res.status(403).render('error', {
            message: 'Access denied',
            user: req.user
        });
    }
    
    res.render('attendance/qr-rotating', {
        title: 'Rotating QR Code Attendance',
        currentPage: 'attendance',
        user: req.user,
        session,
        classDetail: session.class,
        scanUrl: `${process.env.BASE_URL}/qr-attendance/scan`
    });
}));

// ==========================================
// STUDENT ROUTES
// ==========================================

/**
 * POST /qr-attendance/scan
 * Scan QR code and mark attendance (student)
 */
router.post('/scan', requireAuth, asyncHandler(async (req, res) => {
    const { sessionId, token, location } = req.body;
    
    // Validate input
    if (!sessionId || !token) {
        return res.status(400).json({ 
            success: false, 
            message: 'Session ID and token are required' 
        });
    }
    
    // Find session
    const session = await AttendanceSession.findByPk(sessionId, {
        include: [{ model: Class, as: 'class' }]
    });
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            message: 'Session not found' 
        });
    }
    
    // Check if session is active
    if (!session.isActive()) {
        return res.status(400).json({ 
            success: false, 
            message: 'Session has expired or ended' 
        });
    }
    
    // Verify token
    const nowMs = Date.now();
    const isValidToken = verifyToken(
        session.SECRET, 
        session.CLASS_ID, 
        token, 
        nowMs, 
        session.DRIFT_SLICES
    );
    
    // Update scan statistics
    session.TOTAL_SCANS += 1;
    
    // Log scan attempt
    const scanLog = {
        timestamp: new Date(),
        userId: req.user.USER_ID,
        username: req.user.USERNAME,
        token,
        success: isValidToken,
        ip: req.ip,
        userAgent: req.headers['user-agent']
    };
    
    session.SCAN_LOG = [...(session.SCAN_LOG || []), scanLog];
    
    if (!isValidToken) {
        session.FAILED_SCANS += 1;
        await session.save();
        
        logger.warn('Invalid QR token scan attempt', {
            sessionId: session.SESSION_ID,
            userId: req.user.USER_ID,
            token
        });
        
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid or expired QR code. Please scan the latest QR code.' 
        });
    }
    
    // Find or create student record
    let student = await Student.findOne({
        where: {
            CLASS_ID: session.CLASS_ID,
            USER_ID: req.user.USER_ID
        }
    });
    
    if (!student) {
        student = await Student.create({
            NAME: req.user.FULLNAME,
            ROLLNO: req.user.ROLLNO || req.user.USERNAME,
            EMAIL: req.user.EMAIL,
            CLASS_ID: session.CLASS_ID,
            USER_ID: req.user.USER_ID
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
            CLASS_ID: session.CLASS_ID,
            DATE: {
                [Op.gte]: today,
                [Op.lt]: tomorrow
            }
        }
    });
    
    if (existingAttendance) {
        return res.status(400).json({ 
            success: false, 
            message: 'Attendance already marked for today',
            attendance: {
                status: existingAttendance.STATUS,
                markedAt: existingAttendance.MARKED_AT
            }
        });
    }
    
    // Mark attendance
    const attendance = await Attendance.create({
        STUDENT_ID: student.STUDENT_ID,
        CLASS_ID: session.CLASS_ID,
        DATE: today,
        STATUS: 'present',
        LECTURES: session.class.getClassDuration(),
        MARKED_BY: req.user.USER_ID,
        MARKING_METHOD: 'qr',
        LOCATION: location || null,
        DEVICE_INFO: {
            userAgent: req.headers['user-agent'],
            ip: req.ip,
            timestamp: new Date()
        }
    });
    
    // Update session statistics
    session.SUCCESSFUL_SCANS += 1;
    await session.save();
    
    // Update student stats
    await student.updateAttendanceStats();
    
    logger.info('Attendance marked via rotating QR', {
        sessionId: session.SESSION_ID,
        studentId: student.STUDENT_ID,
        classId: session.CLASS_ID,
        attendanceId: attendance.ATTENDANCE_ID
    });
    
    // Check if request is from web browser (render page) or API (return JSON)
    const isApiRequest = req.headers['accept']?.includes('application/json') || req.query.format === 'json';
    
    if (isApiRequest) {
        return res.json({
            success: true,
            message: 'Attendance marked successfully!',
            attendance: {
                date: attendance.DATE,
                status: attendance.STATUS,
                lectures: attendance.LECTURES,
                markedAt: attendance.MARKED_AT
            },
            student: {
                name: student.NAME,
                rollNo: student.ROLLNO,
                attendancePercentage: student.ATTENDANCE_PERCENTAGE
            }
        });
    } else {
        // Render success page for browser
        return res.render('attendance/scan-success', {
            title: 'Attendance Marked',
            user: req.user,
            attendance: {
                date: attendance.DATE,
                status: attendance.STATUS,
                lectures: attendance.LECTURES,
                markedAt: attendance.MARKED_AT
            },
            student: {
                name: student.NAME,
                rollNo: student.ROLLNO,
                attendancePercentage: student.ATTENDANCE_PERCENTAGE
            }
        });
    }
}));

module.exports = router;
