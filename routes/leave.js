const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireStudent, requireTeacher, hasClassAccess } = require('../middleware/auth');
const { validateLeaveRequest } = require('../middleware/validation');
const LeaveRequest = require('../models/LeaveRequest');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const logger = require('../utils/logger');

// Student: Apply for leave
router.post('/apply', requireAuth, requireStudent, validateLeaveRequest, asyncHandler(async (req, res) => {
    const { classId, startDate, endDate, reason, leaveType } = req.body;
    
    // Check validation errors
    if (req.validationErrors) {
        return res.json({
            success: false,
            message: req.validationErrors[0].msg
        });
    }
    
    // Find student record
    const student = await Student.findOne({ 
        where: { 
            CLASS_ID: classId, 
            USER_ID: req.user.USER_ID 
        } 
    });
    
    if (!student) {
        return res.json({
            success: false,
            message: 'You are not enrolled in this class'
        });
    }
    
    // Create leave request
    const leaveRequest = await LeaveRequest.create({
        STUDENT_ID: student.STUDENT_ID,
        CLASS_ID: classId,
        START_DATE: new Date(startDate),
        END_DATE: new Date(endDate),
        REASON: reason,
        LEAVE_TYPE: leaveType
    });
    
    logger.info('Leave request created:', {
        leaveId: leaveRequest.LEAVE_ID,
        studentId: student.STUDENT_ID,
        classId
    });
    
    res.json({
        success: true,
        message: 'Leave request submitted successfully'
    });
}));

// Teacher: View leave requests
router.get('/requests/:classId', requireAuth, requireTeacher, hasClassAccess, asyncHandler(async (req, res) => {
    const { classId } = req.params;
    const { status } = req.query;
    
    let where = { CLASS_ID: classId };
    if (status) {
        where.STATUS = status;
    }
    
    const leaveRequests = await LeaveRequest.findAll({
        where,
        include: [{
            model: Student,
            as: 'student'
        }],
        order: [['createdAt', 'DESC']]
    });
    
    res.render('leave/requests', {
        title: 'Leave Requests',
        currentPage: 'leave',
        classDetail: req.classDoc,
        leaveRequests,
        filterStatus: status
    });
}));

// Teacher: Approve/Reject leave
router.post('/review/:leaveId', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { leaveId } = req.params;
    const { action, comments } = req.body;
    
    const leaveRequest = await LeaveRequest.findByPk(leaveId, {
        include: [{
            model: Student,
            as: 'student'
        }]
    });
    
    if (!leaveRequest) {
        return res.json({ success: false, message: 'Leave request not found' });
    }
    
    // Update leave request
    await leaveRequest.update({
        STATUS: action, // 'approved' or 'rejected'
        REVIEWED_BY: req.user.USER_ID,
        REVIEWED_AT: new Date(),
        REVIEW_COMMENTS: comments
    });
    
    // If approved, mark attendance as 'on-leave' for the date range
    if (action === 'approved') {
        const dates = [];
        let currentDate = new Date(leaveRequest.START_DATE);
        const endDate = new Date(leaveRequest.END_DATE);
        
        while (currentDate <= endDate) {
            dates.push(new Date(currentDate));
            currentDate.setDate(currentDate.getDate() + 1);
        }
        
        // Update or create attendance records
        for (const date of dates) {
            const existing = await Attendance.findOne({
                where: {
                    STUDENT_ID: leaveRequest.student.STUDENT_ID,
                    CLASS_ID: leaveRequest.CLASS_ID,
                    DATE: date
                }
            });
            
            if (existing) {
                await existing.update({
                    STATUS: 'on-leave',
                    LEAVE_REQUEST_ID: leaveRequest.LEAVE_ID,
                    MARKED_BY: req.user.USER_ID,
                    MARKING_METHOD: 'auto'
                });
            } else {
                await Attendance.create({
                    STUDENT_ID: leaveRequest.student.STUDENT_ID,
                    CLASS_ID: leaveRequest.CLASS_ID,
                    DATE: date,
                    STATUS: 'on-leave',
                    LEAVE_REQUEST_ID: leaveRequest.LEAVE_ID,
                    MARKED_BY: req.user.USER_ID,
                    MARKING_METHOD: 'auto'
                });
            }
        }
        
        // Update student stats
        await leaveRequest.student.updateAttendanceStats();
    }
    
    // Create notification for student
    if (leaveRequest.student.USER_ID) {
        await Notification.create({
            USER_ID: leaveRequest.student.USER_ID,
            TITLE: `Leave Request ${action === 'approved' ? 'Approved' : 'Rejected'}`,
            MESSAGE: `Your leave request from ${leaveRequest.START_DATE.toDateString()} to ${leaveRequest.END_DATE.toDateString()} has been ${action}.`,
            TYPE: action === 'approved' ? 'success' : 'warning',
            CATEGORY: 'leave',
            RELATED_CLASS_ID: leaveRequest.CLASS_ID
        });
    }
    
    logger.info('Leave request reviewed:', {
        leaveId,
        action,
        reviewedBy: req.user.USERNAME
    });
    
    res.json({
        success: true,
        message: `Leave request ${action} successfully`
    });
}));

module.exports = router;
