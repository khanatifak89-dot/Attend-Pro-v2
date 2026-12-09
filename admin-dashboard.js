require('dotenv').config();
const { sequelize } = require('./config/database');
const User = require('./models/User');
const Class = require('./models/Class');
const Student = require('./models/Student');
const Attendance = require('./models/Attendance');

async function showDashboard() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connected\n');
        
        // Get statistics
        const totalUsers = await User.count();
        const totalClasses = await Class.count();
        const totalStudents = await Student.count();
        const totalAttendance = await Attendance.count();
        
        console.log('╔' + '═'.repeat(78) + '╗');
        console.log('║' + ' '.repeat(25) + 'ATTENDPRO ADMIN DASHBOARD' + ' '.repeat(28) + '║');
        console.log('╚' + '═'.repeat(78) + '╝\n');
        
        // System Statistics
        console.log('📊 SYSTEM STATISTICS');
        console.log('─'.repeat(80));
        console.log(`Total Users: ${totalUsers}`);
        console.log(`Total Classes: ${totalClasses}`);
        console.log(`Total Students: ${totalStudents}`);
        console.log(`Total Attendance Records: ${totalAttendance}\n`);
        
        // All Users
        const users = await User.findAll({
            attributes: ['USER_ID', 'USERNAME', 'EMAIL', 'FULLNAME', 'ROLE', 'ISACTIVE'],
            order: [['USER_ID', 'ASC']]
        });
        
        console.log('👥 ALL USERS');
        console.log('─'.repeat(80));
        console.log('ID | Username | Email | Full Name | Role | Active');
        console.log('─'.repeat(80));
        users.forEach(user => {
            console.log(`${user.USER_ID} | ${user.USERNAME} | ${user.EMAIL || 'N/A'} | ${user.FULLNAME} | ${user.ROLE} | ${user.ISACTIVE ? 'Yes' : 'No'}`);
        });
        console.log();
        
        // All Classes
        const classes = await Class.findAll({
            attributes: ['CLASS_ID', 'CLASSNAME', 'SUBJECT', 'BRANCH', 'YEAR', 'CLASSCODE'],
            order: [['CLASS_ID', 'ASC']]
        });
        
        console.log('📚 ALL CLASSES');
        console.log('─'.repeat(80));
        if (classes.length > 0) {
            console.log('ID | Class Name | Subject | Branch | Year | Code');
            console.log('─'.repeat(80));
            classes.forEach(cls => {
                console.log(`${cls.CLASS_ID} | ${cls.CLASSNAME} | ${cls.SUBJECT} | ${cls.BRANCH} | ${cls.YEAR} | ${cls.CLASSCODE}`);
            });
        } else {
            console.log('No classes found');
        }
        console.log();
        
        // Students per class
        if (classes.length > 0) {
            console.log('👨‍🎓 STUDENTS PER CLASS');
            console.log('─'.repeat(80));
            for (const cls of classes) {
                const studentCount = await Student.count({ where: { CLASS_ID: cls.CLASS_ID } });
                const students = await Student.findAll({ 
                    where: { CLASS_ID: cls.CLASS_ID },
                    attributes: ['STUDENT_ID', 'NAME', 'ROLLNO'],
                    limit: 5
                });
                console.log(`\nClass: ${cls.CLASSNAME} (${studentCount} students)`);
                if (students.length > 0) {
                    students.forEach(s => {
                        console.log(`  - ${s.ROLLNO}: ${s.NAME}`);
                    });
                    if (studentCount > 5) {
                        console.log(`  ... and ${studentCount - 5} more`);
                    }
                } else {
                    console.log('  No students enrolled');
                }
            }
            console.log();
        }
        
        // Active Sessions
        const [sessions] = await sequelize.query('SELECT * FROM sessions');
        console.log('🔐 ACTIVE SESSIONS');
        console.log('─'.repeat(80));
        if (sessions.length > 0) {
            for (const session of sessions) {
                const data = JSON.parse(session.data);
                if (data.userId) {
                    const user = await User.findByPk(data.userId);
                    console.log(`User: ${user.USERNAME} (${user.FULLNAME}) - Role: ${user.ROLE}`);
                    console.log(`Expires: ${new Date(session.expires).toLocaleString()}`);
                    console.log('─'.repeat(80));
                }
            }
        } else {
            console.log('No active sessions');
        }
        console.log();
        
        // Login Credentials
        console.log('🔑 DEFAULT LOGIN CREDENTIALS');
        console.log('─'.repeat(80));
        console.log('Admin:   username: admin   | password: admin123');
        console.log('Teacher: username: tech1   | password: password123');
        console.log('Teacher: username: tech2   | password: password123');
        console.log('HOD:     username: hod1    | password: password123');
        console.log('Student: username: stud1   | password: password123');
        console.log('─'.repeat(80));
        
        await sequelize.close();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
        process.exit(1);
    }
}

showDashboard();
