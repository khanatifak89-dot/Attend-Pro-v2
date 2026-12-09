const express = require('express');
const router = express.Router();
const { Op, fn, col, where: sequelizeWhere } = require('sequelize');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAuth, requireTeacher, hasClassAccess } = require('../middleware/auth');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');

// Reports dashboard
router.get('/', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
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
    
    const classes = await Class.findAll({ where });
    
    res.render('reports/dashboard', {
        title: 'Reports',
        currentPage: 'reports',
        classes
    });
}));

// Defaulter list (students below minimum attendance)
router.get('/defaulters', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { classId, threshold } = req.query;
    const minThreshold = parseFloat(threshold || process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75);
    
    let where = {};
    
    if (classId) {
        where.CLASS_ID = classId;
    } else if (req.user.ROLE === 'teacher') {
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
    
    const classes = await Class.findAll({ where });
    const classIds = classes.map(c => c.CLASS_ID);
    
    // Find all students in these classes
    const allStudents = await Student.findAll({
        where: { CLASS_ID: { [Op.in]: classIds } },
        include: [{
            model: Class,
            as: 'class',
            attributes: ['CLASSNAME', 'SUBJECT']
        }]
    });
    
    // Filter students below threshold
    const defaulters = allStudents
        .filter(s => {
            const stats = s.STATS || {};
            return (stats.attendancePercentage || 0) < minThreshold;
        })
        .sort((a, b) => {
            const aPercent = (a.STATS || {}).attendancePercentage || 0;
            const bPercent = (b.STATS || {}).attendancePercentage || 0;
            return aPercent - bPercent;
        });
    
    res.render('reports/defaulters', {
        title: 'Defaulters Report',
        currentPage: 'defaulters',
        defaulters,
        threshold: minThreshold,
        classes,
        period: req.query.period || '',
        startDate: req.query.startDate || '',
        endDate: req.query.endDate || '',
        selectedClassId: req.query.classId || ''
    });
}));

// Export defaulters to Excel
router.get('/export-defaulters', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { classId, threshold } = req.query;
    const minThreshold = parseFloat(threshold || process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75);
    
    let where = {};
    
    if (classId) {
        where.CLASS_ID = classId;
    } else if (req.user.ROLE === 'teacher') {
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
    
    const classes = await Class.findAll({ where });
    const classIds = classes.map(c => c.CLASS_ID);
    
    const allStudents = await Student.findAll({
        where: { CLASS_ID: { [Op.in]: classIds } },
        include: [{
            model: Class,
            as: 'class',
            attributes: ['CLASSNAME', 'SUBJECT', 'BRANCH']
        }]
    });
    
    const defaulters = allStudents.filter(s => {
        const stats = s.STATS || {};
        return (stats.attendancePercentage || 0) < minThreshold;
    });
    
    // Create Excel file
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Defaulters Report');
    
    // Add title rows
    worksheet.addRow(['Defaulters Report']);
    worksheet.addRow([`Threshold: ${minThreshold}%`]);
    worksheet.addRow([`Generated: ${new Date().toLocaleString()}`]);
    worksheet.addRow([`Total Defaulters: ${defaulters.length}`]);
    worksheet.addRow([]);
    
    // Merge title cell
    worksheet.mergeCells('A1:F1');
    worksheet.getCell('A1').font = { bold: true, size: 16 };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };
    
    // Add headers
    worksheet.columns = [
        { header: 'Roll No', key: 'rollno', width: 15 },
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Class', key: 'class', width: 25 },
        { header: 'Subject', key: 'subject', width: 25 },
        { header: 'Attendance %', key: 'percentage', width: 15 },
        { header: 'Present/Total', key: 'ratio', width: 15 }
    ];
    
    // Style header row
    const headerRow = worksheet.getRow(6);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFDC3545' }
    };
    
    // Add data
    defaulters.forEach(student => {
        const row = worksheet.addRow({
            rollno: student.ROLLNO,
            name: student.NAME,
            class: student.class?.CLASSNAME || 'N/A',
            subject: student.class?.SUBJECT || 'N/A',
            percentage: Math.round((student.STATS?.attendancePercentage || 0) * 100) / 100,
            ratio: `${student.STATS?.classesAttended || 0}/${student.STATS?.totalClasses || 0}`
        });
        
        // Color code based on severity
        const percentage = student.STATS?.attendancePercentage || 0;
        const percentageCell = row.getCell('percentage');
        
        if (percentage < 50) {
            percentageCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDC3545' }
            };
            percentageCell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
        } else {
            percentageCell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFFFC107' }
            };
        }
    });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=defaulters-report-${Date.now()}.xlsx`);
    
    // Write to response
    await workbook.xlsx.write(res);
    res.end();
}));

// Generate defaulters PDF
router.get('/defaulters-pdf', requireAuth, requireTeacher, asyncHandler(async (req, res) => {
    const { classId, threshold } = req.query;
    const minThreshold = parseFloat(threshold || process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75);
    
    let where = {};
    
    if (classId) {
        where.CLASS_ID = classId;
    } else if (req.user.ROLE === 'teacher') {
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
    
    const classes = await Class.findAll({ where });
    const classIds = classes.map(c => c.CLASS_ID);
    
    const allStudents = await Student.findAll({
        where: { CLASS_ID: { [Op.in]: classIds } },
        include: [{
            model: Class,
            as: 'class',
            attributes: ['CLASSNAME', 'SUBJECT', 'BRANCH']
        }]
    });
    
    const defaulters = allStudents.filter(s => {
        const stats = s.STATS || {};
        return (stats.attendancePercentage || 0) < minThreshold;
    }).sort((a, b) => {
        const aPercent = (a.STATS || {}).attendancePercentage || 0;
        const bPercent = (b.STATS || {}).attendancePercentage || 0;
        return aPercent - bPercent;
    });
    
    // Create PDF
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50 });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=defaulters-report-${Date.now()}.pdf`);
    
    // Pipe PDF to response
    doc.pipe(res);
    
    // Title
    doc.fontSize(24).font('Helvetica-Bold').text('Defaulters Report', { align: 'center' });
    doc.moveDown();
    
    // Info
    doc.fontSize(12).font('Helvetica');
    doc.text(`Threshold: ${minThreshold}%`);
    doc.text(`Total Defaulters: ${defaulters.length}`);
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();
    
    // Draw line
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    // Table header
    const tableTop = doc.y;
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Roll No', 50, tableTop, { width: 70 });
    doc.text('Name', 120, tableTop, { width: 150 });
    doc.text('Class', 270, tableTop, { width: 120 });
    doc.text('Attendance', 390, tableTop, { width: 70 });
    doc.text('Ratio', 460, tableTop, { width: 90 });
    
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
    
    // Table rows
    let y = tableTop + 25;
    doc.font('Helvetica');
    
    defaulters.forEach((student, index) => {
        const percentage = Math.round((student.STATS?.attendancePercentage || 0) * 100) / 100;
        const attended = student.STATS?.classesAttended || 0;
        const total = student.STATS?.totalClasses || 0;
        
        doc.text(student.ROLLNO, 50, y, { width: 70 });
        doc.text(student.NAME, 120, y, { width: 150 });
        doc.text(student.class?.CLASSNAME || 'N/A', 270, y, { width: 120 });
        doc.text(`${percentage}%`, 390, y, { width: 70 });
        doc.text(`${attended}/${total}`, 460, y, { width: 90 });
        
        y += 20;
        
        // Add new page if needed
        if (y > 700) {
            doc.addPage();
            y = 50;
        }
    });
    
    // Footer
    doc.fontSize(8).text(
        `Generated by AttendPro - ${new Date().toLocaleString()}`,
        50,
        750,
        { align: 'center' }
    );
    
    doc.end();
}));

// Class attendance report
router.get('/class/:id', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const classDoc = req.classDoc;
    
    // Get all students
    const students = await Student.findAll({ 
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [['ROLLNO', 'ASC']]
    });
    
    // Date range
    let dateWhere = { CLASS_ID: classDoc.CLASS_ID };
    if (startDate && endDate) {
        dateWhere.DATE = {
            [Op.gte]: new Date(startDate),
            [Op.lte]: new Date(endDate)
        };
    }
    
    // Get attendance records
    const attendanceRecords = await Attendance.findAll({
        where: dateWhere,
        order: [['DATE', 'ASC']]
    });
    
    // Group by student
    const studentAttendance = students.map(student => {
        const records = attendanceRecords.filter(r => r.STUDENT_ID === student.STUDENT_ID);
        const present = records.filter(r => r.STATUS === 'present').length;
        const total = records.length;
        const percentage = total > 0 ? (present / total) * 100 : 0;
        
        return {
            student,
            present,
            absent: total - present,
            total,
            percentage: Math.round(percentage * 100) / 100
        };
    });
    
    res.render('reports/class', {
        title: `Report - ${classDoc.CLASSNAME}`,
        currentPage: 'reports',
        classDetail: classDoc,
        studentAttendance,
        startDate,
        endDate
    });
}));

// Export to Excel (placeholder - will implement in utilities)
router.get('/export/:classId', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    // TODO: Implement Excel export
    res.json({ message: 'Excel export will be implemented in utilities' });
}));

// Export to PDF (placeholder - will implement in utilities)
router.get('/pdf/:classId', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    // TODO: Implement PDF export
    res.json({ message: 'PDF export will be implemented in utilities' });
}));

// Student attendance detail report
router.get('/student/:studentId', requireAuth, asyncHandler(async (req, res) => {
    const { period, startDate, endDate, classId } = req.query;
    const studentId = req.params.studentId;
    
    // Get student details
    const student = await Student.findByPk(studentId, {
        include: [{
            model: Class,
            as: 'class'
        }]
    });
    
    if (!student) {
        return res.status(404).render('error', {
            message: 'Student not found',
            user: req.user
        });
    }
    
    // Calculate date range based on period
    let dateFilter = { STUDENT_ID: studentId };
    let periodLabel = 'All Time';
    
    if (classId) {
        dateFilter.CLASS_ID = classId;
    }
    
    const now = new Date();
    
    if (period === 'today') {
        dateFilter.DATE = now.toISOString().split('T')[0];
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
        // Assume semester is 6 months
        const semesterStart = new Date(now);
        semesterStart.setMonth(semesterStart.getMonth() - 6);
        dateFilter.DATE = { [Op.gte]: semesterStart.toISOString().split('T')[0] };
        periodLabel = 'Current Semester';
    } else if (startDate && endDate) {
        dateFilter.DATE = {
            [Op.gte]: startDate,
            [Op.lte]: endDate
        };
        periodLabel = `${startDate} to ${endDate}`;
    }
    
    // Get attendance records
    const attendanceRecords = await Attendance.findAll({
        where: dateFilter,
        include: [{
            model: Class,
            as: 'class',
            attributes: ['CLASSNAME', 'SUBJECT']
        }],
        order: [['DATE', 'DESC']]
    });
    
    // Calculate statistics
    const total = attendanceRecords.length;
    const present = attendanceRecords.filter(r => r.STATUS === 'present').length;
    const absent = attendanceRecords.filter(r => r.STATUS === 'absent').length;
    const late = attendanceRecords.filter(r => r.STATUS === 'late').length;
    const excused = attendanceRecords.filter(r => r.STATUS === 'excused').length;
    const onLeave = attendanceRecords.filter(r => r.STATUS === 'on-leave').length;
    const percentage = total > 0 ? (present / total) * 100 : 0;
    
    // Get all classes for filter
    const classes = await Class.findAll({
        where: req.user.ROLE === 'teacher' ? {
            [Op.or]: [
                { CREATEDBY: req.user.USER_ID },
                sequelizeWhere(
                    fn('JSON_CONTAINS', col('TEACHERS'), JSON.stringify([req.user.USER_ID])),
                    1
                )
            ]
        } : {}
    });
    
    res.render('reports/student-detail', {
        title: `Attendance Report - ${student.NAME}`,
        currentPage: 'reports',
        student,
        attendanceRecords,
        stats: {
            total,
            present,
            absent,
            late,
            excused,
            onLeave,
            percentage: Math.round(percentage * 100) / 100
        },
        period,
        periodLabel,
        startDate,
        endDate,
        classId,
        classes
    });
}));

// Export class attendance to Excel
router.get('/class-export/:classId', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const classDoc = req.classDoc;
    
    // Get all students
    const students = await Student.findAll({
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [['ROLLNO', 'ASC']]
    });
    
    // Date range filter
    let dateWhere = { CLASS_ID: classDoc.CLASS_ID };
    if (startDate && endDate) {
        dateWhere.DATE = {
            [Op.gte]: new Date(startDate),
            [Op.lte]: new Date(endDate)
        };
    }
    
    // Get attendance records
    const attendanceRecords = await Attendance.findAll({
        where: dateWhere,
        order: [['DATE', 'ASC']]
    });
    
    // Create Excel file
    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Class Attendance');
    
    // Add title
    worksheet.mergeCells('A1:F1');
    worksheet.getCell('A1').value = 'Class Attendance Report';
    worksheet.getCell('A1').font = { bold: true, size: 16 };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };
    
    worksheet.addRow(['Class:', classDoc.CLASSNAME]);
    worksheet.addRow(['Subject:', classDoc.SUBJECT]);
    worksheet.addRow(['Branch:', classDoc.BRANCH]);
    worksheet.addRow(['Generated:', new Date().toLocaleString()]);
    worksheet.addRow([]);
    
    // Headers
    worksheet.columns = [
        { header: 'Roll No', key: 'rollno', width: 15 },
        { header: 'Name', key: 'name', width: 30 },
        { header: 'Present', key: 'present', width: 12 },
        { header: 'Absent', key: 'absent', width: 12 },
        { header: 'Total', key: 'total', width: 12 },
        { header: 'Percentage', key: 'percentage', width: 15 }
    ];
    
    const headerRow = worksheet.getRow(7);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF667EEA' }
    };
    
    // Add student data
    students.forEach(student => {
        const records = attendanceRecords.filter(r => r.STUDENT_ID === student.STUDENT_ID);
        const present = records.filter(r => r.STATUS === 'present').length;
        const total = records.length;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
        
        worksheet.addRow({
            rollno: student.ROLLNO,
            name: student.NAME,
            present,
            absent: total - present,
            total,
            percentage: `${percentage}%`
        });
    });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=class-${classDoc.CLASSNAME}-${Date.now()}.xlsx`);
    
    await workbook.xlsx.write(res);
    res.end();
}));

// Export class attendance to PDF
router.get('/class-pdf/:classId', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;
    const classDoc = req.classDoc;
    
    // Get all students
    const students = await Student.findAll({
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [['ROLLNO', 'ASC']]
    });
    
    // Date range filter
    let dateWhere = { CLASS_ID: classDoc.CLASS_ID };
    if (startDate && endDate) {
        dateWhere.DATE = {
            [Op.gte]: new Date(startDate),
            [Op.lte]: new Date(endDate)
        };
    }
    
    // Get attendance records
    const attendanceRecords = await Attendance.findAll({
        where: dateWhere,
        order: [['DATE', 'ASC']]
    });
    
    // Create PDF
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50 });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=class-${classDoc.CLASSNAME}-${Date.now()}.pdf`);
    
    doc.pipe(res);
    
    // Title
    doc.fontSize(20).font('Helvetica-Bold').text('Class Attendance Report', { align: 'center' });
    doc.moveDown();
    
    // Class info
    doc.fontSize(12).font('Helvetica');
    doc.text(`Class: ${classDoc.CLASSNAME}`);
    doc.text(`Subject: ${classDoc.SUBJECT}`);
    doc.text(`Branch: ${classDoc.BRANCH}`);
    doc.text(`Generated: ${new Date().toLocaleString()}`);
    doc.moveDown();
    
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    // Table header
    const tableTop = doc.y;
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Roll No', 50, tableTop, { width: 70 });
    doc.text('Name', 120, tableTop, { width: 150 });
    doc.text('Present', 270, tableTop, { width: 70 });
    doc.text('Total', 340, tableTop, { width: 70 });
    doc.text('Percentage', 410, tableTop, { width: 100 });
    
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
    
    // Table rows
    let y = tableTop + 25;
    doc.font('Helvetica');
    
    students.forEach(student => {
        const records = attendanceRecords.filter(r => r.STUDENT_ID === student.STUDENT_ID);
        const present = records.filter(r => r.STATUS === 'present').length;
        const total = records.length;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
        
        doc.text(student.ROLLNO, 50, y, { width: 70 });
        doc.text(student.NAME, 120, y, { width: 150 });
        doc.text(present.toString(), 270, y, { width: 70 });
        doc.text(total.toString(), 340, y, { width: 70 });
        doc.text(`${percentage}%`, 410, y, { width: 100 });
        
        y += 20;
        
        if (y > 700) {
            doc.addPage();
            y = 50;
        }
    });
    
    doc.fontSize(8).text(
        `Generated by AttendPro - ${new Date().toLocaleString()}`,
        50,
        750,
        { align: 'center' }
    );
    
    doc.end();
}));

// Class attendance summary with filters
router.get('/class-summary/:classId', requireAuth, hasClassAccess, asyncHandler(async (req, res) => {
    const { period, startDate, endDate } = req.query;
    const classDoc = req.classDoc;
    
    // Calculate date range
    let dateFilter = { CLASS_ID: classDoc.CLASS_ID };
    let periodLabel = 'All Time';
    
    const now = new Date();
    
    if (period === 'today') {
        dateFilter.DATE = now.toISOString().split('T')[0];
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
    } else if (startDate && endDate) {
        dateFilter.DATE = {
            [Op.gte]: startDate,
            [Op.lte]: endDate
        };
        periodLabel = `${startDate} to ${endDate}`;
    }
    
    // Get all students in class
    const students = await Student.findAll({
        where: { CLASS_ID: classDoc.CLASS_ID },
        order: [['ROLLNO', 'ASC']]
    });
    
    // Get attendance records for the period
    const attendanceRecords = await Attendance.findAll({
        where: dateFilter,
        order: [['DATE', 'DESC']]
    });
    
    // Calculate per-student statistics
    const studentStats = students.map(student => {
        const records = attendanceRecords.filter(r => r.STUDENT_ID === student.STUDENT_ID);
        const total = records.length;
        const present = records.filter(r => r.STATUS === 'present').length;
        const absent = records.filter(r => r.STATUS === 'absent').length;
        const late = records.filter(r => r.STATUS === 'late').length;
        const percentage = total > 0 ? (present / total) * 100 : 0;
        
        return {
            student,
            total,
            present,
            absent,
            late,
            percentage: Math.round(percentage * 100) / 100
        };
    });
    
    // Calculate class-wide statistics
    const totalRecords = attendanceRecords.length;
    const totalPresent = attendanceRecords.filter(r => r.STATUS === 'present').length;
    const totalAbsent = attendanceRecords.filter(r => r.STATUS === 'absent').length;
    const classPercentage = totalRecords > 0 ? (totalPresent / totalRecords) * 100 : 0;
    
    res.render('reports/class-summary', {
        title: `Class Summary - ${classDoc.CLASSNAME}`,
        currentPage: 'reports',
        classDetail: classDoc,
        studentStats,
        classStats: {
            totalRecords,
            totalPresent,
            totalAbsent,
            percentage: Math.round(classPercentage * 100) / 100,
            totalStudents: students.length
        },
        period,
        periodLabel,
        startDate,
        endDate
    });
}));

module.exports = router;
