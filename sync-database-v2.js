/**
 * sync-database-v2.js - Sync database with new AttendanceSession table
 * Run: node sync-database-v2.js
 */

require('dotenv').config();
const { sequelize } = require('./config/database');
const AttendanceSession = require('./models/AttendanceSession');

(async () => {
    try {
        console.log('\n🔄 Syncing database with new AttendanceSession table...\n');
        
        // Test connection
        await sequelize.authenticate();
        console.log('✅ Database connected\n');
        
        // Sync only AttendanceSession table
        await AttendanceSession.sync({ alter: true });
        console.log('✅ AttendanceSession table created/updated\n');
        
        console.log('📊 Table Schema:');
        console.log('  - SESSION_ID (PRIMARY KEY)');
        console.log('  - CLASS_ID (FOREIGN KEY → classes)');
        console.log('  - STARTED_BY (FOREIGN KEY → users)');
        console.log('  - SECRET (64 chars)');
        console.log('  - STARTED_AT');
        console.log('  - EXPIRES_AT');
        console.log('  - ENDED_AT');
        console.log('  - IS_ACTIVE');
        console.log('  - QR_ROTATION_SECONDS');
        console.log('  - DRIFT_SLICES');
        console.log('  - GEOFENCE_* fields');
        console.log('  - Statistics fields');
        console.log('  - SCAN_LOG (JSON)\n');
        
        console.log('✅ Database sync complete!\n');
        
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
})();
