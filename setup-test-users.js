// Setup test users for security testing
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');
const Student = require('./models/Student');
const Class = require('./models/Class');

async function setupUsers() {
    try {
        await connectDatabase();
        
        console.log('Setting up test users...\n');
        
        // 1. Reset teacher passwords
        const tech1 = await User.findOne({ where: { USERNAME: 'tech1' } });
        if (tech1) {
            tech1.PASSWORD = 'teacher123';
            await tech1.save();
            console.log('✓ tech1 password reset to teacher123');
        }
        
        const tech2 = await User.findOne({ where: { USERNAME: 'tech2' } });
        if (tech2) {
            tech2.PASSWORD = 'teacher123';
            await tech2.save();
            console.log('✓ tech2 password reset to teacher123');
        }
        
        // 2. Create or update student user
        let studentUser = await User.findOne({ where: { EMAIL: 'stud1@test.com' } });
        
        if (!studentUser) {
            studentUser = await User.create({
                USERNAME: 'stud1',
                FULLNAME: 'Test Student 1',
                EMAIL: 'stud1@test.com',
                PASSWORD: 'student123',
                ROLE: 'student',
                ISACTIVE: true,
                PHONENUMBER: '9876543210'
            });
            console.log('✓ Created student user: stud1');
        } else {
            studentUser.PASSWORD = 'student123';
            studentUser.ISACTIVE = true;
            await studentUser.save();
            console.log('✓ Updated student user: stud1');
        }
        
        // 3. Find or create a test class for tech1
        let testClass = await Class.findOne({ where: { CREATEDBY: tech1.USER_ID } });
        
        if (!testClass) {
            testClass = await Class.create({
                CLASSNAME: 'Test Class 1',
                BRANCH: 'CSE',
                SEMESTER: 1,
                CREATEDBY: tech1.USER_ID,
                ISACTIVE: true
            });
            console.log('✓ Created test class for tech1');
        }
        
        // 4. Create or update student profile
        let studentProfile = await Student.findOne({ where: { USER_ID: studentUser.USER_ID } });
        
        if (!studentProfile) {
            studentProfile = await Student.create({
                USER_ID: studentUser.USER_ID,
                CLASS_ID: testClass.CLASS_ID,
                NAME: 'Test Student 1',
                ENROLLMENT_NO: 'TEST001',
                ROLLNO: '1',
                ISACTIVE: true
            });
            console.log('✓ Created student profile');
        } else {
            studentProfile.CLASS_ID = testClass.CLASS_ID;
            studentProfile.ISACTIVE = true;
            await studentProfile.save();
            console.log('✓ Updated student profile');
        }
        
        console.log('\n=== Test Users Ready ===');
        console.log('Teacher 1: tech1 / teacher123');
        console.log('Teacher 2: tech2 / teacher123');
        console.log('Student: stud1@test.com / student123');
        console.log(`Test Class ID: ${testClass.CLASS_ID}`);
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

setupUsers();
