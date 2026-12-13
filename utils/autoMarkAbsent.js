const { Op } = require('sequelize');
const Class = require('../models/Class');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const logger = require('./logger');

/**
 * Auto-mark students as absent if they haven't been marked present
 * for classes scheduled on a specific date
 */
async function autoMarkAbsent(date = null) {
    try {
        // Get current date in local timezone (IST)
        const targetDate = date ? new Date(date) : new Date();
        
        // Format as YYYY-MM-DD in local timezone
        const year = targetDate.getFullYear();
        const month = String(targetDate.getMonth() + 1).padStart(2, '0');
        const day = String(targetDate.getDate()).padStart(2, '0');
        const dateString = `${year}-${month}-${day}`;
        
        logger.info('Auto-mark absent started', { date: dateString });
        
        // Get all active classes
        const classes = await Class.findAll({
            where: { ISACTIVE: true }
        });
        
        let totalMarked = 0;
        
        for (const classDoc of classes) {
            // Get all students in this class
            const students = await Student.findAll({
                where: { 
                    CLASS_ID: classDoc.CLASS_ID,
                    ISACTIVE: true
                }
            });
            
            if (students.length === 0) continue;
            
            // Get attendance records for this class on this date
            const markedStudents = await Attendance.findAll({
                where: {
                    CLASS_ID: classDoc.CLASS_ID,
                    DATE: dateString
                },
                attributes: ['STUDENT_ID']
            });
            
            const markedStudentIds = markedStudents.map(a => a.STUDENT_ID);
            
            // Find students who weren't marked
            const unmarkedStudents = students.filter(s => !markedStudentIds.includes(s.STUDENT_ID));
            
            // Mark them as absent
            for (const student of unmarkedStudents) {
                await Attendance.create({
                    STUDENT_ID: student.STUDENT_ID,
                    CLASS_ID: classDoc.CLASS_ID,
                    DATE: dateString,
                    STATUS: 'absent',
                    LECTURES: classDoc.getClassDuration ? classDoc.getClassDuration() : 1,
                    MARKING_METHOD: 'auto',
                    MARKED_BY: null,
                    MARKED_AT: new Date()
                });
                
                // Update student stats
                await student.updateAttendanceStats();
                
                totalMarked++;
            }
            
            if (unmarkedStudents.length > 0) {
                logger.info('Auto-marked students absent', {
                    classId: classDoc.CLASS_ID,
                    className: classDoc.CLASSNAME,
                    count: unmarkedStudents.length,
                    date: dateString
                });
            }
        }
        
        logger.info('Auto-mark absent completed', {
            date: dateString,
            totalMarked
        });
        
        return {
            success: true,
            date: dateString,
            totalMarked,
            classesProcessed: classes.length
        };
        
    } catch (error) {
        logger.error('Auto-mark absent failed', error);
        throw error;
    }
}

/**
 * Auto-mark absent for a specific class
 */
async function autoMarkAbsentForClass(classId, date = null) {
    try {
        // Get current date in local timezone (IST)
        const targetDate = date ? new Date(date) : new Date();
        
        // Format as YYYY-MM-DD in local timezone
        const year = targetDate.getFullYear();
        const month = String(targetDate.getMonth() + 1).padStart(2, '0');
        const day = String(targetDate.getDate()).padStart(2, '0');
        const dateString = `${year}-${month}-${day}`;
        
        const classDoc = await Class.findByPk(classId);
        if (!classDoc) {
            throw new Error('Class not found');
        }
        
        // Get all students in this class
        const students = await Student.findAll({
            where: { 
                CLASS_ID: classId,
                ISACTIVE: true
            }
        });
        
        if (students.length === 0) {
            return {
                success: true,
                message: 'No students in this class',
                totalMarked: 0
            };
        }
        
        // Get attendance records for this class on this date
        const markedStudents = await Attendance.findAll({
            where: {
                CLASS_ID: classId,
                DATE: dateString
            },
            attributes: ['STUDENT_ID']
        });
        
        const markedStudentIds = markedStudents.map(a => a.STUDENT_ID);
        
        // Find students who weren't marked
        const unmarkedStudents = students.filter(s => !markedStudentIds.includes(s.STUDENT_ID));
        
        // Mark them as absent
        for (const student of unmarkedStudents) {
            await Attendance.create({
                STUDENT_ID: student.STUDENT_ID,
                CLASS_ID: classId,
                DATE: dateString,
                STATUS: 'absent',
                LECTURES: classDoc.getClassDuration ? classDoc.getClassDuration() : 1,
                MARKING_METHOD: 'auto',
                MARKED_BY: null,
                MARKED_AT: new Date()
            });
            
            // Update student stats
            await student.updateAttendanceStats();
        }
        
        logger.info('Auto-marked students absent for class', {
            classId,
            className: classDoc.CLASSNAME,
            count: unmarkedStudents.length,
            date: dateString
        });
        
        return {
            success: true,
            className: classDoc.CLASSNAME,
            totalMarked: unmarkedStudents.length,
            date: dateString,
            totalStudents: students.length,
            alreadyMarked: markedStudentIds.length
        };
        
    } catch (error) {
        logger.error('Auto-mark absent for class failed', error);
        throw error;
    }
}

module.exports = {
    autoMarkAbsent,
    autoMarkAbsentForClass
};
