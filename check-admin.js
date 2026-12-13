// Check admin user in database
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');

async function checkAdmin() {
    try {
        await connectDatabase();
        
        console.log('Checking for admin user...\n');
        
        const admin = await User.findOne({ where: { USERNAME: 'admin' } });
        
        if (admin) {
            console.log('✓ Admin user found!');
            console.log('  USERNAME:', admin.USERNAME);
            console.log('  EMAIL:', admin.EMAIL);
            console.log('  ROLE:', admin.ROLE);
            console.log('  ISACTIVE:', admin.ISACTIVE);
            console.log('  CREATEDAT:', admin.CREATEDAT);
        } else {
            console.log('✗ Admin user NOT found in database');
            console.log('\nAll users:');
            const users = await User.findAll({ limit: 10 });
            users.forEach(u => {
                console.log(`  - ${u.USERNAME} (${u.ROLE}) - Active: ${u.ISACTIVE}`);
            });
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkAdmin();
