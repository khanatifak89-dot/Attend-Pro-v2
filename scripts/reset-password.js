/**
 * reset-password.js - Reset user password
 * 
 * Usage:
 *   node reset-password.js <username> <new-password>
 * 
 * Example:
 *   node reset-password.js admin NewSecurePass123
 *   node reset-password.js tech1 MyPassword456
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const { sequelize } = require('../config/database');
const User = require('../models/User');

// Get command line arguments
const args = process.argv.slice(2);
const username = args[0];
const newPassword = args[1];

if (!username || !newPassword) {
    console.log('\n❌ Usage: node reset-password.js <username> <new-password>\n');
    console.log('Examples:');
    console.log('  node reset-password.js admin NewSecurePass123');
    console.log('  node reset-password.js tech1 MyPassword456\n');
    process.exit(1);
}

(async () => {
    try {
        // Connect to database
        await sequelize.authenticate();
        console.log('\n✅ Database connected\n');
        
        // Find user
        const user = await User.findOne({ where: { USERNAME: username } });
        
        if (!user) {
            console.log(`❌ User "${username}" not found\n`);
            console.log('💡 Available users:');
            const allUsers = await User.findAll({ attributes: ['USERNAME', 'FULLNAME', 'ROLE'] });
            allUsers.forEach(u => {
                console.log(`   - ${u.USERNAME} (${u.FULLNAME}) - Role: ${u.ROLE}`);
            });
            console.log('');
            process.exit(1);
        }
        
        console.log('👤 User found:');
        console.log(`   Username:  ${user.USERNAME}`);
        console.log(`   Full Name: ${user.FULLNAME}`);
        console.log(`   Email:     ${user.EMAIL}`);
        console.log(`   Role:      ${user.ROLE}`);
        console.log('');
        
        // Hash new password
        console.log('🔐 Hashing new password...');
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update password
        user.PASSWORD = hashedPassword;
        await user.save();
        
        console.log('✅ Password updated successfully!\n');
        console.log('📝 Login Credentials:');
        console.log(`   Username: ${username}`);
        console.log(`   Password: ${newPassword}`);
        console.log('');
        console.log('🌐 Login at: http://localhost:3000/login\n');
        
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        process.exit(1);
    }
})();
