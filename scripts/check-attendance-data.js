require('dotenv').config();
const { sequelize } = require('../config/database');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Student = require('../models/Student');
const { Op } = require('sequelize');

async function checkAttendanceData() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connected');
        
        // Check total attendance records
        const totalAttendance = await Attendance.count();
        console.log(`\n📊 Total Attendance Records: ${totalAttendance}`);
        
        if (totalAttendance === 0) {
            console.log('\n⚠️  No attendance data found!');
            console.log('Creating sample attendance data...\n');
            
            // Get all classes and students
            const classes = await Class.findAll({ limit: 3 });
            
            if (classes.length === 0) {
                console.log('❌ No classes found. Please create classes first.');
                process.exit(1);
            }
            
            const today = new Date();
            const dates = [];
            
            // Generate last 7 days
            for (let i = 0; i < 7; i++) {
                const date = new Date(today);
                date.setDate(date.getDate() - i);
                dates.push(date.toISOString().split('T')[0]);
            }
            
            console.log(`📅 Generating attendance for dates: ${dates.join(', ')}\n`);
            
            let recordsCreated = 0;
            
            for (const cls of classes) {
                const students = await Student.findAll({ 
                    where: { CLASS_ID: cls.CLASS_ID },
                    limit: 10
                });
                
                console.log(`Class: ${cls.CLASSNAME} - ${students.length} students`);
                
                for (const date of dates) {
                    for (const student of students) {
                        // Random attendance status (80% present, 20% absent)
                        const status = Math.random() > 0.2 ? 'present' : 'absent';
                        
                        try {
                            await Attendance.create({
                                STUDENT_ID: student.STUDENT_ID,
                                CLASS_ID: cls.CLASS_ID,
                                DATE: date,
                                STATUS: status,
                                MARKING_METHOD: 'manual',
                                MARKED_BY: cls.CREATEDBY
                            });
                            recordsCreated++;
                        } catch (error) {
                            // Skip duplicates
                            if (!error.message.includes('Duplicate')) {
                                console.error(`Error creating attendance: ${error.message}`);
                            }
                        }
                    }
                }
            }
            
            console.log(`\n✅ Created ${recordsCreated} attendance records`);
        } else {
            // Show attendance statistics
            console.log('\n📈 Attendance Statistics:');
            
            const stats = await Attendance.findAll({
                attributes: [
                    'STATUS',
                    [sequelize.fn('COUNT', sequelize.col('STATUS')), 'count']
                ],
                group: ['STATUS'],
                raw: true
            });
            
            stats.forEach(stat => {
                console.log(`   ${stat.STATUS}: ${stat.count}`);
            });
            
            // Show date range
            const minDate = await Attendance.min('DATE');
            const maxDate = await Attendance.max('DATE');
            console.log(`\n📅 Date Range: ${minDate} to ${maxDate}`);
            
            // Show sample records
            console.log('\n📋 Sample Records:');
            const samples = await Attendance.findAll({
                limit: 10,
                order: [['DATE', 'DESC']],
                attributes: ['ATTENDANCE_ID', 'STUDENT_ID', 'CLASS_ID', 'DATE', 'STATUS'],
                raw: true
            });
            
            samples.forEach(record => {
                console.log(`   ID: ${record.ATTENDANCE_ID}, Date: ${record.DATE}, Student: ${record.STUDENT_ID}, Class: ${record.CLASS_ID}, Status: ${record.STATUS}`);
            });
            
            // Test the analytics query
            console.log('\n🔍 Testing Analytics Query:');
            const testStats = await Attendance.findAll({
                attributes: [
                    'STATUS',
                    [sequelize.fn('COUNT', sequelize.col('STATUS')), 'count']
                ],
                group: ['STATUS'],
                raw: true
            });
            
            console.log('   Status Distribution:');
            testStats.forEach(stat => {
                console.log(`      ${stat.STATUS}: ${stat.count}`);
            });
        }
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkAttendanceData();
