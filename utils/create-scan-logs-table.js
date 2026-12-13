/**
 * create-scan-logs-table.js
 * Migration to create scan_logs table for QR scan audit trail
 */

require('dotenv').config();
const { sequelize } = require('../config/database');

async function createScanLogsTable() {
    try {
        console.log('Creating scan_logs table...');
        
        await sequelize.query(`
            CREATE TABLE IF NOT EXISTS scan_logs (
                LOG_ID INT AUTO_INCREMENT PRIMARY KEY,
                SESSION_ID INT NOT NULL,
                USER_ID INT NOT NULL,
                SUCCESS BOOLEAN NOT NULL DEFAULT FALSE,
                REASON VARCHAR(100) NULL COMMENT 'Failure reason: invalid_token, not_enrolled, already_marked, etc.',
                IP_ADDRESS VARCHAR(45) NULL COMMENT 'IPv4 or IPv6 address',
                CREATED_AT DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_session (SESSION_ID),
                INDEX idx_user (USER_ID),
                INDEX idx_created (CREATED_AT),
                FOREIGN KEY (SESSION_ID) REFERENCES attendance_sessions(SESSION_ID) ON DELETE CASCADE,
                FOREIGN KEY (USER_ID) REFERENCES users(USER_ID) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='QR scan audit trail';
        `);
        
        console.log('✓ scan_logs table created successfully');
        
        // Verify table structure
        const [tables] = await sequelize.query(`SHOW TABLES LIKE 'scan_logs'`);
        if (tables.length > 0) {
            console.log('✓ Table exists in database');
            
            // Show columns
            const [columns] = await sequelize.query(`DESCRIBE scan_logs`);
            console.log('\nTable structure:');
            columns.forEach(col => {
                console.log(`  - ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'}`);
            });
        }
        
        await sequelize.close();
        console.log('\n✓ Migration complete');
        process.exit(0);
        
    } catch (error) {
        console.error('✗ Migration failed:', error.message);
        await sequelize.close();
        process.exit(1);
    }
}

// Run migration
if (require.main === module) {
    createScanLogsTable();
}

module.exports = createScanLogsTable;
