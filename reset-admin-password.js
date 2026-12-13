// Reset admin password to admin123
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');

async function resetPassword() {
    try {
        await connectDatabase();
        
        const admin = await User.findOne({ where: { USERNAME: 'admin' } });
        
        if (!admin) {
            console.log('✗ Admin user not found');
            process.exit(1);
        }
        
        console.log('Resetting admin password to: admin123\n');
        
        // Set new password (will be hashed by User model)
        admin.PASSWORD = 'admin123';
        await admin.save();
        
        console.log('✓ Password reset successful!');
        
        // Verify it works
        const test = await admin.comparePassword('admin123');
        if (test) {
            console.log('✓ Verification passed - admin123 is now working!');
        } else {
            console.log('✗ Verification failed - something went wrong');
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

resetPassword();
