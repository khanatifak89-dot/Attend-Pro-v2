// Debug auto-mark absent logic
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const Class = require('./models/Class');
const Student = require('./models/Student');
const Attendance = require('./models/Attendance');

async function debugAutoMark() {
    try {
        await connectDatabase();
        
        const targetDate = new Date();
        targetDate.setHours(0, 0, 0, 0);
        const dateString = targetDate.toISOString().split('T')[0];
        
        console.log('=== Debug Auto-Mark Absent ===');
        console.log('Target Date:', dateString);
        console.log();
        
        // Get Test1's class (Class ID 3)
        const testClass = await Class.findByPk(3);
        
        if (!testClass) {
            console.log('Test class not found');
            process.exit(1);
        }
        
        console.log('Class:', testClass.CLASSNAME, '(ID:', testClass.CLASS_ID, ')');
        
        // Get all students
        const students = await Student.findAll({
            where: { 
                CLASS_ID: testClass.CLASS_ID,
                ISACTIVE: true
            }
        });
        
        console.log('Total Students:', students.length);
        console.log('Student IDs:', students.map(s => s.STUDENT_ID).join(', '));
        console.log();
        
        // Get today's attendance
        const attendanceRecords = await Attendance.findAll({
            where: {
                CLASS_ID: testClass.CLASS_ID,
                DATE: dateString
            }
        });
        
        console.log('Attendance Records Found:', attendanceRecords.length);
        attendanceRecords.forEach(a => {
            console.log(`  - Student ${a.STUDENT_ID}: ${a.STATUS} (Method: ${a.MARKING_METHOD}, Date: ${a.DATE})`);
        });
        console.log();
        
        const markedStudentIds = attendanceRecords.map(a => a.STUDENT_ID);
        console.log('Already Marked Student IDs:', markedStudentIds.join(', ') || 'None');
        
        const unmarkedStudents = students.filter(s => !markedStudentIds.includes(s.STUDENT_ID));
        console.log('Unmarked Students:', unmarkedStudents.length);
        console.log('Unmarked Student IDs:', unmarkedStudents.map(s => s.STUDENT_ID).join(', ') || 'None');
        
        console.log();
        console.log('=== Result ===');
        console.log('Should mark absent:', unmarkedStudents.length, 'students');
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

debugAutoMark();
