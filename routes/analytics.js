const express = require('express');
const router = express.Router();
const { Op, fn, col, where: sequelizeWhere } = require('sequelize');
const { sequelize } = require('../config/database');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireTeacher, hasClassAccess } = require('../middleware/auth');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');

// Analytics dashboard
router.get('/', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { period, startDate, endDate, branch } = req.query;
    
    let where = {};
    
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
    
    // Branch filter (if provided)
    if (branch) {
        where.BRANCH = branch;
    }
    
    const classes = await Class.findAll({ where, attributes: ['CLASS_ID', 'CLASSNAME', 'SUBJECT', 'BRANCH'] });
    const classIds = classes.map(c => c.CLASS_ID);
    
    // Get all unique branches for filter dropdown
    const allBranches = await Class.findAll({
        attributes: [[sequelize.fn('DISTINCT', sequelize.col('BRANCH')), 'BRANCH']],
        where: req.user.ROLE === 'hod' ? { BRANCH: req.user.DEPARTMENT } : {},
        raw: true
    });
    
    // Initialize default values
    let totalStudents = 0;
    let totalClasses = classes.length;
    let attendanceStats = [];
    let studentsAtRisk = [];
    let classWiseStats = [];
    let periodLabel = 'Current Semester'; // Default label
    let dateFilter = {};
    
    // Only proceed if user has classes
    if (classIds.length > 0) {
        const now = new Date();
        
        // DEFAULT: Show current semester (6 months) if no period specified
        if (!period && !startDate && !endDate) {
            const semesterStart = new Date(now);
            semesterStart.setMonth(semesterStart.getMonth() - 6);
            dateFilter.DATE = { [Op.gte]: semesterStart.toISOString().split('T')[0] };
            periodLabel = 'Current Semester';
        } else if (period === 'today') {
            const today = now.toISOString().split('T')[0];
            dateFilter.DATE = today;
            periodLabel = 'Today';
        } else if (period === 'week') {
            const weekAgo = new Date(now);
            weekAgo.setDate(weekAgo.getDate() - 7);
            dateFilter.DATE = { [Op.gte]: weekAgo.toISOString().split('T')[0] };
            periodLabel = 'Last 7 Days';
        } else if (period === 'month') {
            const monthAgo = new Date(now);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            dateFilter.DATE = { [Op.gte]: monthAgo.toISOString().split('T')[0] };
            periodLabel = 'Last Month';
        } else if (period === 'semester') {
            const semesterStart = new Date(now);
            semesterStart.setMonth(semesterStart.getMonth() - 6);
            dateFilter.DATE = { [Op.gte]: semesterStart.toISOString().split('T')[0] };
            periodLabel = 'Current Semester';
        } else if ((period === 'custom' || !period) && startDate && endDate) {
            dateFilter.DATE = {
                [Op.between]: [startDate, endDate]
            };
            periodLabel = `${startDate} to ${endDate}`;
        }
        
        // Overall statistics
        totalStudents = await Student.count({ where: { CLASS_ID: { [Op.in]: classIds } } });
        
        // Build attendance where clause
        const attendanceWhereClause = {
            CLASS_ID: { [Op.in]: classIds },
            ...dateFilter
        };
        
        // Attendance statistics - group by status (with date filter)
        attendanceStats = await Attendance.findAll({
            where: attendanceWhereClause,
            attributes: [
                'STATUS',
                [sequelize.fn('COUNT', sequelize.col('STATUS')), 'count']
            ],
            group: ['STATUS'],
            raw: true
        });
        
        // Students at risk (below threshold) - calculate based on filtered period
        const threshold = parseInt(process.env.MINIMUM_ATTENDANCE_PERCENTAGE) || 75;
        const allStudents = await Student.findAll({
            where: { CLASS_ID: { [Op.in]: classIds } },
            attributes: ['STUDENT_ID', 'NAME', 'ROLLNO', 'CLASS_ID'],
            include: [{
                model: Class,
                as: 'class',
                attributes: ['CLASSNAME']
            }]
        });
        
        // Calculate attendance for each student in the filtered period
        const studentsWithAttendance = await Promise.all(allStudents.map(async (student) => {
            const studentAttendance = await Attendance.findAll({
                where: {
                    STUDENT_ID: student.STUDENT_ID,
                    CLASS_ID: student.CLASS_ID,
                    ...dateFilter
                },
                attributes: ['STATUS']
            });
            
            const total = studentAttendance.length;
            const present = studentAttendance.filter(r => r.STATUS === 'present').length;
            const percentage = total > 0 ? (present / total) * 100 : 0;
            
            return {
                ...student.toJSON(),
                periodAttendance: {
                    total,
                    present,
                    percentage: Math.round(percentage * 100) / 100
                }
            };
        }));
        
        // Filter students at risk (only those with attendance records and below threshold)
        studentsAtRisk = studentsWithAttendance
            .filter(s => s.periodAttendance.total > 0 && s.periodAttendance.percentage < threshold)
            .sort((a, b) => a.periodAttendance.percentage - b.periodAttendance.percentage);
        
        // Class-wise attendance (for the filtered period)
        classWiseStats = await Promise.all(classes.map(async (cls) => {
            const students = await Student.count({ where: { CLASS_ID: cls.CLASS_ID } });
            
            const classAttendance = await Attendance.findAll({
                where: {
                    CLASS_ID: cls.CLASS_ID,
                    ...dateFilter
                },
                attributes: ['STATUS']
            });
            
            const total = classAttendance.length;
            const present = classAttendance.filter(r => r.STATUS === 'present').length;
            const avgAttendance = total > 0 ? (present / total) * 100 : 0;
            
            return {
                className: cls.CLASSNAME,
                subject: cls.SUBJECT || 'N/A',
                totalStudents: students,
                averageAttendance: Math.round(avgAttendance * 100) / 100,
                totalRecords: total
            };
        }));
        
        // Filter out classes with no attendance records for cleaner charts
        classWiseStats = classWiseStats.filter(c => c.totalRecords > 0);
    }
    
    const threshold = parseInt(process.env.MINIMUM_ATTENDANCE_PERCENTAGE) || 75;
    
    res.render('analytics/dashboard', {
        title: 'Analytics',
        currentPage: 'analytics',
        totalStudents,
        totalClasses,
        attendanceStats,
        studentsAtRisk,
        classWiseStats,
        threshold,
        period: period || '',
        periodLabel,
        startDate: startDate || '',
        endDate: endDate || '',
        branches: allBranches.map(b => b.BRANCH).filter(b => b), // Remove null values
        selectedBranch: branch || ''
    });
}));

// Class-specific analytics
router.get('/class/:id', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const classDoc = req.classDoc;
    
    // Get all students
    const students = await Student.findAll({ where: { CLASS_ID: classDoc.CLASS_ID } });
    
    // Update stats for all students
    await Promise.all(students.map(s => s.updateAttendanceStats()));
    
    // Reload students with updated stats
    const updatedStudents = await Student.findAll({ 
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [[sequelize.literal("CAST(JSON_EXTRACT(STATS, '$.attendancePercentage') AS DECIMAL(5,2))"), 'ASC']]
    });
    
    // Attendance trend (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const attendanceRecords = await Attendance.findAll({
        where: {
            CLASS_ID: classDoc.CLASS_ID,
            DATE: { [Op.gte]: thirtyDaysAgo }
        },
        attributes: [
            'DATE',
            'STATUS',
            [sequelize.fn('COUNT', sequelize.col('ATTENDANCE_ID')), 'count']
        ],
        group: ['DATE', 'STATUS'],
        order: [['DATE', 'ASC']],
        raw: true
    });
    
    // Process trend data
    const trendMap = {};
    attendanceRecords.forEach(record => {
        const dateStr = record.DATE;
        if (!trendMap[dateStr]) {
            trendMap[dateStr] = { _id: dateStr, present: 0, absent: 0, total: 0 };
        }
        const count = parseInt(record.count);
        trendMap[dateStr].total += count;
        if (record.STATUS === 'present') {
            trendMap[dateStr].present += count;
        } else if (record.STATUS === 'absent') {
            trendMap[dateStr].absent += count;
        }
    });
    
    const attendanceTrend = Object.values(trendMap);
    
    // Status distribution
    const statusDistribution = await Attendance.findAll({
        where: { CLASS_ID: classDoc.CLASS_ID },
        attributes: [
            'STATUS',
            [sequelize.fn('COUNT', sequelize.col('STATUS')), 'count']
        ],
        group: ['STATUS'],
        raw: true
    });
    
    res.render('analytics/class', {
        title: `Analytics - ${classDoc.CLASSNAME}`,
        currentPage: 'analytics',
        classDetail: classDoc,
        students: updatedStudents,
        attendanceTrend,
        statusDistribution,
        threshold: parseInt(process.env.MINIMUM_ATTENDANCE_PERCENTAGE) || 75
    });
}));

module.exports = router;
