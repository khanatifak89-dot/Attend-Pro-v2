require('dotenv').config();
const { sequelize } = require('../config/database');
const User = require('../models/User');

async function checkUsers() {
    try {
        // Connect to database
        await sequelize.authenticate();
        console.log('✅ Database connected\n');
        
        // Get all users
        const users = await User.findAll({
            attributes: ['USER_ID', 'USERNAME', 'EMAIL', 'FULLNAME', 'ROLE', 'ISACTIVE', 'createdAt'],
            order: [['USER_ID', 'ASC']]
        });
        
        console.log('='.repeat(80));
        console.log('ALL USERS IN DATABASE');
        console.log('='.repeat(80));
        console.log(`Total Users: ${users.length}\n`);
        
        users.forEach(user => {
            console.log(`ID: ${user.USER_ID}`);
            console.log(`Username: ${user.USERNAME}`);
            console.log(`Email: ${user.EMAIL || 'N/A'}`);
            console.log(`Full Name: ${user.FULLNAME}`);
            console.log(`Role: ${user.ROLE}`);
            console.log(`Active: ${user.ISACTIVE ? 'Yes' : 'No'}`);
            console.log(`Created: ${user.createdAt}`);
            console.log('-'.repeat(80));
        });
        
        console.log('\n📝 LOGIN CREDENTIALS (from sample data):');
        console.log('='.repeat(80));
        console.log('Admin Account:');
        console.log('  Username: admin');
        console.log('  Password: admin123');
        console.log('  Role: admin\n');
        
        console.log('Teacher Accounts:');
        console.log('  Username: tech1 | Password: password123 | Role: teacher');
        console.log('  Username: tech2 | Password: password123 | Role: teacher\n');
        
        console.log('HOD Account:');
        console.log('  Username: hod1 | Password: password123 | Role: hod\n');
        
        console.log('Student Accounts:');
        console.log('  Username: stud1 | Password: password123 | Role: student');
        console.log('  Username: stud2 | Password: password123 | Role: student');
        console.log('  Username: stud3 | Password: password123 | Role: student\n');
        
        console.log('='.repeat(80));
        console.log('Note: Passwords are hashed in the database using bcrypt');
        console.log('='.repeat(80));
        
        await sequelize.close();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkUsers();
