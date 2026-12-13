require('dotenv').config();
const {sequelize} = require('./config/database');

const targetDate = new Date();
const year = targetDate.getFullYear();
const month = String(targetDate.getMonth() + 1).padStart(2, '0');
const day = String(targetDate.getDate()).padStart(2, '0');
const dateString = `${year}-${month}-${day}`;

console.log('=== Checking Today:', dateString, '===\n');

sequelize.authenticate()
    .then(() => sequelize.query('SELECT STUDENT_ID, STATUS, MARKING_METHOD FROM attendance WHERE CLASS_ID=3 AND DATE=?', {
        replacements: [dateString]
    }))
    .then(([records]) => {
        console.log('Found', records.length, 'records for Class 3 today:\n');
        records.forEach(r => {
            console.log(`  Student ${r.STUDENT_ID}: ${r.STATUS} (${r.MARKING_METHOD})`);
        });
        process.exit(0);
    })
    .catch(e => {
        console.error('Error:', e.message);
        process.exit(1);
    });
