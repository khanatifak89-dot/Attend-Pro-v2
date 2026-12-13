// Test script to diagnose server startup issues
process.env.TZ = 'Asia/Kolkata';

console.log('Step 1: Loading .env...');
require('dotenv').config();
console.log('✓ .env loaded');

console.log('\nStep 2: Loading models...');
try {
    require('./models');
    console.log('✓ Models loaded successfully');
} catch (error) {
    console.error('✗ Models loading failed:', error.message);
    console.error(error.stack);
    process.exit(1);
}

console.log('\nStep 3: Loading routes...');
try {
    const authRoutes = require('./routes/auth');
    console.log('✓ auth routes loaded');
    
    const dashboardRoutes = require('./routes/dashboard');
    console.log('✓ dashboard routes loaded');
    
    const classRoutes = require('./routes/class');
    console.log('✓ class routes loaded');
    
    const attendanceRoutes = require('./routes/attendance');
    console.log('✓ attendance routes loaded');
    
    const qrAttendanceRoutes = require('./routes/qr-attendance');
    console.log('✓ qr-attendance routes loaded');
    
    const studentRoutes = require('./routes/student');
    console.log('✓ student routes loaded');
    
    const analyticsRoutes = require('./routes/analytics');
    console.log('✓ analytics routes loaded');
    
    const leaveRoutes = require('./routes/leave');
    console.log('✓ leave routes loaded');
    
    const notificationRoutes = require('./routes/notification');
    console.log('✓ notification routes loaded');
    
    const announcementRoutes = require('./routes/announcement');
    console.log('✓ announcement routes loaded');
    
    const reportRoutes = require('./routes/report');
    console.log('✓ report routes loaded');
    
    const userRoutes = require('./routes/user');
    console.log('✓ user routes loaded');
    
    const adminRoutes = require('./routes/admin');
    console.log('✓ admin routes loaded');
    
    console.log('\n✓ All routes loaded successfully');
    
} catch (error) {
    console.error('\n✗ Route loading failed:', error.message);
    console.error(error.stack);
    process.exit(1);
}

console.log('\nStep 4: Testing database connection...');
const { connectDatabase } = require('./config/database');
connectDatabase()
    .then(() => {
        console.log('✓ Database connected successfully');
        console.log('\n✅ All startup checks passed!');
        process.exit(0);
    })
    .catch(error => {
        console.error('✗ Database connection failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    });
