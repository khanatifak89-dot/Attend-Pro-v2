/**
 * test-qr-api.js - Test QR attendance API
 * Run: node test-qr-api.js
 */

const http = require('http');

async function testAPI() {
    console.log('🧪 Testing QR Attendance API\n');
    
    // Test data
    const testData = JSON.stringify({
        classId: 3,  // Replace with actual class ID
        duration: 60
    });
    
    const options = {
        hostname: 'localhost',
        port: 3000,
        path: '/qr-attendance/session/start',
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': testData.length,
            'Cookie': 'connect.sid=your-session-cookie'  // Need actual session cookie
        }
    };
    
    console.log('📤 Sending POST request to /qr-attendance/session/start');
    console.log('Body:', JSON.parse(testData));
    console.log('');
    
    const req = http.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
            data += chunk;
        });
        
        res.on('end', () => {
            console.log('📥 Response Status:', res.statusCode);
            console.log('📥 Response Headers:', res.headers);
            console.log('📥 Response Body:', data);
            
            try {
                const json = JSON.parse(data);
                console.log('\n✅ Parsed JSON:', JSON.stringify(json, null, 2));
            } catch (e) {
                console.log('\n❌ Not JSON response');
            }
        });
    });
    
    req.on('error', (error) => {
        console.error('❌ Error:', error.message);
    });
    
    req.write(testData);
    req.end();
}

testAPI();
