// Check Test1 user details
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');
const Class = require('./models/Class');
const Student = require('./models/Student');

async function checkTest1() {
    try {
        await connectDatabase();
        
        const user = await User.findOne({ where: { USERNAME: 'Test1' } });
        
        if (!user) {
            console.log('✗ Test1 user not found');
            process.exit(1);
        }
        
        console.log('=== Test1 User Details ===');
        console.log('Username:', user.USERNAME);
        console.log('Email:', user.EMAIL);
        console.log('Role:', user.ROLE);
        console.log('Active:', user.ISACTIVE);
        console.log('User ID:', user.USER_ID);
        
        if (user.ROLE === 'teacher') {
            console.log('\n=== Classes created by Test1 ===');
            const classes = await Class.findAll({ where: { CREATEDBY: user.USER_ID } });
            if (classes.length > 0) {
                classes.forEach(c => {
                    console.log(`- Class ${c.CLASS_ID}: ${c.CLASSNAME} (${c.BRANCH} - Sem ${c.SEMESTER})`);
                });
            } else {
                console.log('No classes found');
            }
        } else if (user.ROLE === 'student') {
            console.log('\n=== Student Profile ===');
            const student = await Student.findOne({ where: { USER_ID: user.USER_ID } });
            if (student) {
                console.log('Student ID:', student.STUDENT_ID);
                console.log('Class ID:', student.CLASS_ID);
                console.log('Enrollment:', student.ENROLLMENT_NO);
                console.log('Roll No:', student.ROLLNO);
            } else {
                console.log('No student profile found');
            }
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkTest1();
