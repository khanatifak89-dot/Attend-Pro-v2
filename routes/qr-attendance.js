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
const rateLimit = require('express-rate-limit');
const { requireAuth, hasClassManagementAccess } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { sliceIndex, makeToken, verifyToken } = require('../utils/tokens');
const AttendanceSession = require('../models/AttendanceSession');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Class = require('../models/Class');
const ScanLog = require('../models/ScanLog');
const logger = require('../utils/logger');

// ==========================================
// RATE LIMITERS
// ==========================================

/**
 * Scan Rate Limiter
 * Prevents abuse of scan endpoint (10 requests per minute per user)
 * Uses userId (not IP) to avoid blocking entire campus on shared WiFi
 */
const scanLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10, // 10 requests per minute
    keyGenerator: (req) => `scan:u:${req.session?.userId || req.ip}`,
    standardHeaders: true,
    legacyHeaders: false,
    message: { 
        success: false, 
        message: 'Too many scan attempts. Please wait a minute.' 
    }
});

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
    
    // Check permissions (same policy as hasClassManagementAccess)
    const userId = req.user.USER_ID;
    const userRole = req.user.ROLE;
    
    const isAdmin = ['admin', 'principal'].includes(userRole);
    const isOwnerTeacher = userRole === 'teacher' && classDoc.CREATEDBY === userId;
    const isHodOfBranch = userRole === 'hod' && req.user.DEPARTMENT === classDoc.BRANCH;
    
    if (!isAdmin && !isOwnerTeacher && !isHodOfBranch) {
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
    
    // Create new session with clamped duration (5-180 minutes)
    const sessionDuration = Math.min(Math.max(parseInt(duration) || 60, 5), 180);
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
    
    // Check access FIRST (before any side effects like heartbeat update)
    // Authorization must come before state changes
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
    
    // Check for stale session (no heartbeat for 45 seconds)
    const lastSeen = new Date(session.LAST_SEEN_AT);
    const now = new Date();
    const secondsSinceLastSeen = (now - lastSeen) / 1000;
    
    if (secondsSinceLastSeen > 45) {
        logger.warn('Session stale - no heartbeat', { sessionId, secondsSinceLastSeen });
        await session.endSession();
        return res.status(400).json({ 
            success: false, 
            message: 'Session expired due to inactivity' 
        });
    }
    
    // Update heartbeat (only after authorization passed)
    session.LAST_SEEN_AT = now;
    await session.save({ fields: ['LAST_SEEN_AT'] });
    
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
    
    logger.debug('Token generated', { sessionId, slice });
    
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
 * End an active session - ALWAYS requires authentication
 */
router.post('/session/:sessionId/end', requireAuth, asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    
    const session = await AttendanceSession.findByPk(sessionId);
    
    if (!session) {
        return res.status(404).json({ 
            success: false, 
            message: 'Session not found' 
        });
    }
    
    // Check access - only owner or admin can end
    if (req.user.ROLE !== 'admin' && session.STARTED_BY !== req.user.USER_ID) {
        return res.status(403).json({ 
            success: false, 
            message: 'Access denied' 
        });
    }
    
    await session.endSession();
    
    logger.info('QR attendance session ended', {
        sessionId: session.SESSION_ID,
        endedBy: req.user.USER_ID,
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
 * Scan QR code and mark attendance (student only)
 */
router.post('/scan', requireAuth, scanLimiter, asyncHandler(async (req, res) => {
    const { sessionId, token, location } = req.body;
    
    // Check if user is a student
    if (req.user.ROLE !== 'student') {
        return res.status(403).json({ 
            success: false, 
            message: 'Only students can mark attendance' 
        });
    }
    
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
    
    // Check if student is enrolled in this class
    const student = await Student.findOne({
        where: {
            CLASS_ID: session.CLASS_ID,
            USER_ID: req.user.USER_ID,
            ISACTIVE: true
        }
    });
    
    if (!student) {
        return res.status(403).json({ 
            success: false, 
            message: 'You are not enrolled in this class' 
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
    
    if (!isValidToken) {
        // Atomic increment for failed scans
        await AttendanceSession.increment(
            { TOTAL_SCANS: 1, FAILED_SCANS: 1 },
            { where: { SESSION_ID: session.SESSION_ID } }
        );
        
        // Log failed scan
        await ScanLog.create({
            SESSION_ID: session.SESSION_ID,
            USER_ID: req.user.USER_ID,
            SUCCESS: false,
            REASON: 'invalid_token',
            IP_ADDRESS: req.ip || req.connection.remoteAddress
        });
        
        logger.warn('Invalid QR token scan attempt', {
            sessionId: session.SESSION_ID,
            userId: req.user.USER_ID,
            studentId: student.STUDENT_ID
        });
        
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid or expired QR code. Please scan the latest QR code.' 
        });
    }
    
    // Check if already marked today (IST timezone)
    // Note: process.env.TZ is already set to 'Asia/Kolkata' in server.js
    const todayIST = new Date();
    todayIST.setHours(0, 0, 0, 0);
    const tomorrowIST = new Date(todayIST);
    tomorrowIST.setDate(tomorrowIST.getDate() + 1);
    
    const existingAttendance = await Attendance.findOne({
        where: {
            STUDENT_ID: student.STUDENT_ID,
            CLASS_ID: session.CLASS_ID,
            DATE: {
                [Op.gte]: todayIST,
                [Op.lt]: tomorrowIST
            }
        }
    });
    
    if (existingAttendance) {
        // Atomic increment for failed scan
        await AttendanceSession.increment(
            { TOTAL_SCANS: 1, FAILED_SCANS: 1 },
            { where: { SESSION_ID: session.SESSION_ID } }
        );
        
        // Log failed scan
        await ScanLog.create({
            SESSION_ID: session.SESSION_ID,
            USER_ID: req.user.USER_ID,
            SUCCESS: false,
            REASON: 'already_marked',
            IP_ADDRESS: req.ip || req.connection.remoteAddress
        });
        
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
    try {
        const attendance = await Attendance.create({
            STUDENT_ID: student.STUDENT_ID,
            CLASS_ID: session.CLASS_ID,
            DATE: todayIST,
            STATUS: 'present',
            MARKED_BY: req.user.USER_ID,
            MARKED_AT: new Date(),
            MARKING_METHOD: 'qr',
            LECTURES: session.class.getClassDuration ? session.class.getClassDuration() : 1
        });
        
        // Update student attendance percentage (non-blocking)
        // If this fails, we still want to return success since attendance was marked
        try {
            await student.updateAttendanceStats();
        } catch (statsError) {
            logger.error('Failed to update attendance stats', {
                studentId: student.STUDENT_ID,
                error: statsError.message
            });
            // Don't throw - attendance is already marked successfully
        }
        
        // Atomic increment for successful scan
        await AttendanceSession.increment(
            { TOTAL_SCANS: 1, SUCCESSFUL_SCANS: 1 },
            { where: { SESSION_ID: session.SESSION_ID } }
        );
        
        // Log successful scan
        await ScanLog.create({
            SESSION_ID: session.SESSION_ID,
            USER_ID: req.user.USER_ID,
            SUCCESS: true,
            REASON: null,
            IP_ADDRESS: req.ip || req.connection.remoteAddress
        });
        
        logger.info('QR attendance marked successfully', {
            sessionId: session.SESSION_ID,
            studentId: student.STUDENT_ID,
            classId: session.CLASS_ID
        });
        
        res.json({
            success: true,
            message: 'Attendance marked successfully',
            attendance: {
                status: attendance.STATUS,
                date: attendance.DATE,
                markedAt: attendance.MARKED_AT
            }
        });
    } catch (error) {
        // Handle unique constraint violation (double-tap race condition)
        if (error.name === 'SequelizeUniqueConstraintError') {
            // Atomic increment for failed scan
            await AttendanceSession.increment(
                { TOTAL_SCANS: 1, FAILED_SCANS: 1 },
                { where: { SESSION_ID: session.SESSION_ID } }
            );
            
            // Log failed scan
            await ScanLog.create({
                SESSION_ID: session.SESSION_ID,
                USER_ID: req.user.USER_ID,
                SUCCESS: false,
                REASON: 'duplicate_entry',
                IP_ADDRESS: req.ip || req.connection.remoteAddress
            });
            
            return res.status(400).json({ 
                success: false, 
                message: 'Attendance already marked for today' 
            });
        }
        throw error;
    }
}));

module.exports = router;
