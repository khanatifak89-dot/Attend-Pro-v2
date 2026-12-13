// Test admin password
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');

async function testPassword() {
    try {
        await connectDatabase();
        
        const admin = await User.findOne({ where: { USERNAME: 'admin' } });
        
        if (!admin) {
            console.log('✗ Admin user not found');
            process.exit(1);
        }
        
        console.log('Testing password: admin123\n');
        
        const isValid = await admin.comparePassword('admin123');
        
        if (isValid) {
            console.log('✓ Password is CORRECT - admin123 works!');
        } else {
            console.log('✗ Password is WRONG - admin123 does not match');
            console.log('\nTrying other common passwords...');
            
            const passwords = ['admin', 'password', 'Admin@123', 'admin@123'];
            for (const pwd of passwords) {
                const test = await admin.comparePassword(pwd);
                if (test) {
                    console.log(`✓ Found working password: ${pwd}`);
                    break;
                } else {
                    console.log(`  ✗ ${pwd} - wrong`);
                }
            }
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
}

testPassword();
