/**
 * Add LAST_SEEN_AT column to attendance_sessions table
 * Run this once: node utils/add-heartbeat-column.js
 */

require('dotenv').config();
const { sequelize } = require('../config/database');

async function addHeartbeatColumn() {
    try {
        console.log('Connecting to database...');
        await sequelize.authenticate();
        console.log('Connected!');
        
        console.log('Adding LAST_SEEN_AT column to attendance_sessions...');
        
        try {
            await sequelize.query(`
                ALTER TABLE attendance_sessions 
                ADD COLUMN LAST_SEEN_AT DATETIME DEFAULT CURRENT_TIMESTAMP
                COMMENT 'Last heartbeat from teacher page'
            `);
            console.log('✅ Column added successfully!');
        } catch (error) {
            if (error.message.includes('Duplicate column name')) {
                console.log('✅ Column already exists, skipping...');
            } else {
                throw error;
            }
        }
        await sequelize.close();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

addHeartbeatColumn();
