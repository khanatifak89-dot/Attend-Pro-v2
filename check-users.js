// Check all users
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const { connectDatabase } = require('./config/database');
const User = require('./models/User');

async function checkUsers() {
    try {
        await connectDatabase();
        
        console.log('=== All Users in Database ===\n');
        
        const users = await User.findAll({ 
            attributes: ['USER_ID', 'USERNAME', 'EMAIL', 'ROLE', 'ISACTIVE'],
            order: [['ROLE', 'ASC']]
        });
        
        if (users.length === 0) {
            console.log('No users found!');
        } else {
            users.forEach(u => {
                console.log(`${u.USER_ID}. ${u.USERNAME} - ${u.ROLE} (${u.EMAIL}) - Active: ${u.ISACTIVE}`);
            });
            
            console.log(`\nTotal: ${users.length} users`);
            console.log(`Admin: ${users.filter(u => u.ROLE === 'admin').length}`);
            console.log(`Teachers: ${users.filter(u => u.ROLE === 'teacher').length}`);
            console.log(`Students: ${users.filter(u => u.ROLE === 'student').length}`);
        }
        
        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkUsers();
