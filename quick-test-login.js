// Quick login test
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testLogin() {
    console.log('Testing login with admin credentials...\n');
    
    try {
        const response = await axios.post(
            `${BASE_URL}/login`,
            { username: 'admin', password: 'admin123' },
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                maxRedirects: 0,
                validateStatus: null
            }
        );
        
        console.log('Status:', response.status);
        console.log('Headers:', response.headers['set-cookie']);
        
        if (response.status === 302 && response.headers.location === '/dashboard') {
            console.log('\n✓ Login successful!');
        } else if (response.status === 200) {
            console.log('\n✗ Login failed - credentials might be wrong');
            console.log('Response:', response.data.substring(0, 200));
        }
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testLogin();
