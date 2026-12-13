require('dotenv').config();
const {sequelize} = require('./config/database');

const targetDate = new Date();
const year = targetDate.getFullYear();
const month = String(targetDate.getMonth() + 1).padStart(2, '0');
const day = String(targetDate.getDate()).padStart(2, '0');
const todayString = `${year}-${month}-${day}`;

console.log('=== Auto-Mark Absent Debug ===');
console.log('Today Date String:', todayString);
console.log('Current Time:', new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
console.log();

sequelize.authenticate()
    .then(() => {
        return sequelize.query(`
            SELECT 
                s.STUDENT_ID,
                s.NAME,
                a.DATE,
                a.STATUS,
                a.MARKING_METHOD,
                TIME(a.MARKED_AT) as MARKED_TIME
            FROM students s
            LEFT JOIN attendance a ON a.STUDENT_ID = s.STUDENT_ID AND a.DATE = ?
            WHERE s.CLASS_ID = 3 AND s.ISACTIVE = 1
            ORDER BY s.STUDENT_ID
        `, {
            replacements: [todayString]
        });
    })
    .then(([records]) => {
        console.log('Students and Today\'s Attendance:\n');
        
        let marked = 0;
        let unmarked = 0;
        
        records.forEach(r => {
            if (r.DATE) {
                console.log(`✓ Student ${r.STUDENT_ID} (${r.NAME}): ${r.STATUS} at ${r.MARKED_TIME} (${r.MARKING_METHOD})`);
                marked++;
            } else {
                console.log(`✗ Student ${r.STUDENT_ID} (${r.NAME}): NOT MARKED`);
                unmarked++;
            }
        });
        
        console.log('\n=== Summary ===');
        console.log('Total Students:', records.length);
        console.log('Already Marked:', marked);
        console.log('Unmarked (should mark absent):', unmarked);
        
        process.exit(0);
    })
    .catch(e => {
        console.error('Error:', e.message);
        process.exit(1);
    });
