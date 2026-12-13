/**
 * get-users.js - Get all registered users from database
 * Run: node get-users.js
 */

require('dotenv').config();
const { sequelize } = require('../config/database');
const User = require('../models/User');

(async () => {
    try {
        // Connect to database
        await sequelize.authenticate();
        console.log('\n✅ Database connected\n');
        
        // Get all users
        const users = await User.findAll({
            attributes: ['USER_ID', 'USERNAME', 'EMAIL', 'FULLNAME', 'ROLE', 'ISACTIVE', 'createdAt'],
            order: [['USER_ID', 'ASC']]
        });
        
        console.log('📊 ALL REGISTERED USERS');
        console.log('='.repeat(100));
        
        if (users.length === 0) {
            console.log('\n❌ No users found in database\n');
            process.exit(0);
        }
        
        users.forEach((user, index) => {
            console.log(`\n👤 User #${index + 1}:`);
            console.log(`   ID:        ${user.USER_ID}`);
            console.log(`   Username:  ${user.USERNAME}`);
            console.log(`   Email:     ${user.EMAIL}`);
            console.log(`   Full Name: ${user.FULLNAME}`);
            console.log(`   Role:      ${user.ROLE.toUpperCase()}`);
            console.log(`   Active:    ${user.ISACTIVE ? '✅ Yes' : '❌ No'}`);
            console.log(`   Created:   ${user.createdAt.toLocaleString()}`);
            console.log('-'.repeat(100));
        });
        
        console.log(`\n✅ Total Users: ${users.length}`);
        console.log('\n⚠️  NOTE: Passwords are hashed with bcrypt - cannot be displayed');
        console.log('💡 To reset password, create a new user or use password reset feature\n');
        
        // Show role breakdown
        const roleCount = {};
        users.forEach(u => {
            roleCount[u.ROLE] = (roleCount[u.ROLE] || 0) + 1;
        });
        
        console.log('📈 Role Distribution:');
        Object.entries(roleCount).forEach(([role, count]) => {
            console.log(`   ${role.toUpperCase()}: ${count}`);
        });
        console.log('');
        
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
})();
