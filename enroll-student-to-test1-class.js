// Enroll stud1 to Test1's class
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');
const Student = require('./models/Student');
const Class = require('./models/Class');

async function enrollStudent() {
    try {
        await connectDatabase();
        
        // Find Test1's class
        const teacher = await User.findOne({ where: { USERNAME: 'Test1' } });
        const testClass = await Class.findOne({ where: { CREATEDBY: teacher.USER_ID } });
        
        // Find stud1
        const studentUser = await User.findOne({ where: { EMAIL: 'stud1@test.com' } });
        const student = await Student.findOne({ where: { USER_ID: studentUser.USER_ID } });
        
        console.log('Current situation:');
        console.log('- Test1 owns Class ID:', testClass.CLASS_ID, `(${testClass.CLASSNAME})`);
        console.log('- stud1 is enrolled in Class ID:', student.CLASS_ID);
        
        if (student.CLASS_ID !== testClass.CLASS_ID) {
            console.log('\n✏ Updating student enrollment...');
            student.CLASS_ID = testClass.CLASS_ID;
            await student.save();
            console.log('✓ stud1 now enrolled in Test1\'s class (ID:', testClass.CLASS_ID, ')');
        } else {
            console.log('\n✓ stud1 already enrolled in Test1\'s class');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

enrollStudent();
