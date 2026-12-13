require('dotenv').config();
const {sequelize} = require('./config/database');

const targetDate = new Date();
const year = targetDate.getFullYear();
const month = String(targetDate.getMonth() + 1).padStart(2, '0');
const day = String(targetDate.getDate()).padStart(2, '0');
const todayString = `${year}-${month}-${day}`;

console.log('Deleting Student 11\'s record for today:', todayString);

sequelize.authenticate()
    .then(() => {
        return sequelize.query('DELETE FROM attendance WHERE CLASS_ID=3 AND STUDENT_ID=11 AND DATE=?', {
            replacements: [todayString]
        });
    })
    .then(([result]) => {
        console.log('Deleted', result.affectedRows, 'record(s)');
        console.log('\nNow run auto-mark absent and it should mark Student 11 as absent!');
        process.exit(0);
    })
    .catch(e => {
        console.error('Error:', e.message);
        process.exit(1);
    });
