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
        
        console.log('\n📝 LOGIN CREDENTIALS:');
        console.log('='.repeat(80));
        console.log('Admin Account:');
        console.log('  Username: admin');
        console.log('  Password: (Set via ADMIN_DEFAULT_PASSWORD in .env)');
        console.log('  Role: admin\n');
        
        console.log('Test Accounts (if created):');
        console.log('  Refer to .env file for TEST_* credentials');
        console.log('  Default password for local dev: 123456\n');
        
        console.log('='.repeat(80));
        console.log('Note: All passwords are hashed in the database using bcrypt');
        console.log('      Credentials are stored in .env file (not in git)');
        console.log('='.repeat(80));
        
        await sequelize.close();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkUsers();
