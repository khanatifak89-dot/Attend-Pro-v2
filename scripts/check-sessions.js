require('dotenv').config();
const { sequelize } = require('../config/database');

async function checkSessions() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connected\n');
        
        // Check if sessions table exists
        const [tables] = await sequelize.query("SHOW TABLES LIKE 'sessions'");
        
        if (tables.length === 0) {
            console.log('ℹ️  Sessions are stored in memory (not in database)');
            console.log('This is the default configuration for development.\n');
            console.log('To track sessions, you would need to:');
            console.log('1. Install express-mysql-session');
            console.log('2. Configure session store in config/session.js\n');
            console.log('Current active sessions are only visible in server memory.');
        } else {
            // Query sessions
            const [sessions] = await sequelize.query('SELECT * FROM sessions');
            console.log('='.repeat(80));
            console.log('ACTIVE SESSIONS');
            console.log('='.repeat(80));
            console.log(`Total Sessions: ${sessions.length}\n`);
            
            sessions.forEach((session, index) => {
                const data = JSON.parse(session.data);
                console.log(`Session ${index + 1}:`);
                console.log(`  Session ID: ${session.session_id}`);
                console.log(`  User ID: ${data.userId || 'Not logged in'}`);
                console.log(`  Expires: ${new Date(session.expires)}`);
                console.log('-'.repeat(80));
            });
        }
        
        await sequelize.close();
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkSessions();
