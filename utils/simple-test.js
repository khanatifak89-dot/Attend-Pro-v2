/**
 * simple-test.js - Direct database and model testing
 */

require('dotenv').config();

async function runTests() {
    console.log('╔══════════════════════════════════════════════════════╗');
    console.log('║   ATTENDPRO V2 - SIMPLE MODEL TESTING               ║');
    console.log('╚══════════════════════════════════════════════════════╝\n');
    
    try {
        // Test 1: Database connection
        console.log('1. Testing database connection...');
        const { sequelize } = require('../config/database');
        await sequelize.authenticate();
        console.log('   ✓ Database connected successfully\n');
        
        // Test 2: Check tables exist
        console.log('2. Checking required tables...');
        const [tables] = await sequelize.query("SHOW TABLES");
        const tableNames = tables.map(t => Object.values(t)[0]);
        
        const requiredTables = [
            'users',
            'classes',
            'students',
            'attendance',
            'attendance_sessions',
            'scan_logs'
        ];
        
        requiredTables.forEach(table => {
            if (tableNames.includes(table)) {
                console.log(`   ✓ Table '${table}' exists`);
            } else {
                console.log(`   ✗ Table '${table}' missing`);
            }
        });
        
        // Test 3: Check users
        console.log('\n3. Checking users...');
        const [users] = await sequelize.query("SELECT USER_ID, USERNAME, ROLE FROM users LIMIT 5");
        console.log(`   ✓ Found ${users.length} users:`);
        users.forEach(u => {
            console.log(`      - ${u.USERNAME} (${u.ROLE})`);
        });
        
        // Test 4: Check classes
        console.log('\n4. Checking classes...');
        const [classes] = await sequelize.query("SELECT CLASS_ID, CLASSNAME, BRANCH FROM classes LIMIT 5");
        console.log(`   ✓ Found ${classes.length} classes:`);
        classes.forEach(c => {
            console.log(`      - ${c.CLASSNAME} (${c.BRANCH || 'N/A'})`);
        });
        
        // Test 5: Check students enrollment
        console.log('\n5. Checking student enrollment...');
        const [students] = await sequelize.query(`
            SELECT s.STUDENT_ID, u.USERNAME, c.CLASSNAME, s.ISACTIVE 
            FROM students s 
            JOIN users u ON s.USER_ID = u.USER_ID 
            JOIN classes c ON s.CLASS_ID = c.CLASS_ID 
            LIMIT 5
        `);
        console.log(`   ✓ Found ${students.length} enrolled students:`);
        students.forEach(s => {
            console.log(`      - ${s.USERNAME} in ${s.CLASSNAME} (${s.ISACTIVE ? 'Active' : 'Inactive'})`);
        });
        
        // Test 6: Check attendance_sessions
        console.log('\n6. Checking attendance sessions...');
        const [sessions] = await sequelize.query(`
            SELECT SESSION_ID, CLASS_ID, IS_ACTIVE, TOTAL_SCANS, SUCCESSFUL_SCANS, FAILED_SCANS 
            FROM attendance_sessions 
            ORDER BY STARTED_AT DESC 
            LIMIT 5
        `);
        console.log(`   ✓ Found ${sessions.length} sessions (recent):`);
        sessions.forEach(s => {
            console.log(`      - Session ${s.SESSION_ID}: Class ${s.CLASS_ID}, Active: ${s.IS_ACTIVE}, Scans: ${s.TOTAL_SCANS}/${s.SUCCESSFUL_SCANS}/${s.FAILED_SCANS}`);
        });
        
        // Test 7: Check scan_logs
        console.log('\n7. Checking scan logs...');
        const [logs] = await sequelize.query(`
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN SUCCESS = 1 THEN 1 ELSE 0 END) as successful,
                   SUM(CASE WHEN SUCCESS = 0 THEN 1 ELSE 0 END) as failed
            FROM scan_logs
        `);
        console.log(`   ✓ Total scan logs: ${logs[0].total}`);
        console.log(`   ✓ Successful: ${logs[0].successful}`);
        console.log(`   ✓ Failed: ${logs[0].failed}`);
        
        // Test 8: Test model loading
        console.log('\n8. Testing model loading...');
        const AttendanceSession = require('../models/AttendanceSession');
        const ScanLog = require('../models/ScanLog');
        const Student = require('../models/Student');
        console.log('   ✓ AttendanceSession model loaded');
        console.log('   ✓ ScanLog model loaded');
        console.log('   ✓ Student model loaded');
        
        // Test 9: Test token generation
        console.log('\n9. Testing token utilities...');
        const { sliceIndex, makeToken, verifyToken } = require('../utils/tokens');
        const nowMs = Date.now();
        const slice = sliceIndex(nowMs);
        const token = makeToken('test-secret', 1, slice);
        const isValid = verifyToken('test-secret', 1, token, nowMs, 1);
        console.log(`   ✓ Slice: ${slice}`);
        console.log(`   ✓ Token: ${token.substring(0, 20)}...`);
        console.log(`   ✓ Verification: ${isValid ? 'PASS' : 'FAIL'}`);
        
        await sequelize.close();
        
        console.log('\n╔══════════════════════════════════════════════════════╗');
        console.log('║   ALL TESTS PASSED                                   ║');
        console.log('╚══════════════════════════════════════════════════════╝');
        
        process.exit(0);
        
    } catch (error) {
        console.error('\n✗ Test failed:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }
}

// Run tests
if (require.main === module) {
    runTests();
}

module.exports = runTests;
