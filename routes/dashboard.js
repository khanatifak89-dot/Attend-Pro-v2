const express = require('express');
const router = express.Router();
const { Op, fn, col, where: sequelizeWhere } = require('sequelize');
const { sequelize } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const Announcement = require('../models/Announcement');

// Main dashboard
router.get('/', requireAuth, asyncHandler(async (req, res) => {
    const dashboardData = { user: req.user };
    
    // Get unread notifications count
    dashboardData.unreadNotifications = await Notification.count({
        where: {
            USER_ID: req.user.USER_ID,
            IS_READ: false
        }
    });
    
    // Get recent announcements
    const announcementWhere = {
        IS_ACTIVE: true,
        [Op.or]: [
            { TARGET_AUDIENCE: 'all' },
            { TARGET_AUDIENCE: req.user.ROLE === 'student' ? 'students' : 'teachers' }
        ]
    };
    
    dashboardData.recentAnnouncements = await Announcement.findAll({
        where: announcementWhere,
        order: [['PUBLISHED_AT', 'DESC']],
        limit: 5,
        include: [{
            model: User,
            as: 'creator',
            attributes: ['FULLNAME']
        }]
    });
    
    if (req.user.ROLE === 'admin' || req.user.ROLE === 'principal') {
        // Admin/Principal dashboard
        dashboardData.totalUsers = await User.count();
        dashboardData.totalClasses = await Class.count();
        dashboardData.totalStudents = await Student.count();
        dashboardData.activeClasses = await Class.count({ where: { ISACTIVE: true } });
        
        // Today's attendance
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        dashboardData.todayAttendance = await Attendance.count({
            where: {
                DATE: {
                    [Op.gte]: today,
                    [Op.lt]: tomorrow
                }
            }
        });
        
        // Recent classes
        dashboardData.recentClasses = await Class.findAll({
            order: [['createdAt', 'DESC']],
            limit: 5,
            include: [{
                model: User,
                as: 'creator',
                attributes: ['FULLNAME']
            }]
        });
        
    } else if (req.user.ROLE === 'hod') {
        // HOD dashboard - department specific
        const departmentClasses = await Class.findAll({ 
            where: { BRANCH: req.user.DEPARTMENT }
        });
        const classIds = departmentClasses.map(c => c.CLASS_ID);
        
        dashboardData.departmentClasses = departmentClasses.length;
        dashboardData.departmentStudents = await Student.count({ 
            where: { CLASS_ID: { [Op.in]: classIds } }
        });
        
        // Today's attendance in department
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        dashboardData.todayAttendance = await Attendance.count({
            where: {
                CLASS_ID: { [Op.in]: classIds },
                DATE: {
                    [Op.gte]: today,
                    [Op.lt]: tomorrow
                }
            }
        });
        
        dashboardData.recentClasses = departmentClasses.slice(0, 5);
        
    } else if (req.user.ROLE === 'teacher') {
        // Teacher dashboard
        const myClasses = await Class.findAll({
            where: {
                [Op.or]: [
                    { CREATEDBY: req.user.USER_ID },
                    sequelizeWhere(
                        fn('JSON_CONTAINS', col('TEACHERS'), JSON.stringify([req.user.USER_ID])),
                        1
                    )
                ]
            }
        });
        const classIds = myClasses.map(c => c.CLASS_ID);
        
        dashboardData.myClasses = myClasses.length;
        dashboardData.myStudents = await Student.count({ 
            where: { CLASS_ID: { [Op.in]: classIds } }
        });
        
        // Today's attendance
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        dashboardData.todayAttendance = await Attendance.count({
            where: {
                CLASS_ID: { [Op.in]: classIds },
                DATE: {
                    [Op.gte]: today,
                    [Op.lt]: tomorrow
                }
            }
        });
        
        dashboardData.recentClasses = myClasses.slice(0, 5);
        
    } else if (req.user.ROLE === 'student') {
        // Student dashboard - redirect to student portal
        return res.redirect('/student/portal');
    }
    
    res.render('dashboard/index', dashboardData);
}));

module.exports = router;
