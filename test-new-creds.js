// Test new credentials
process.env.TZ = 'Asia/Kolkata';
require('dotenv').config();

const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testLogin() {
    console.log('Testing login with Test1 / 123456...\n');
    
    try {
        const response = await axios.post(
            `${BASE_URL}/login`,
            { username: 'Test1', password: '123456' },
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                maxRedirects: 0,
                validateStatus: null
            }
        );
        
        console.log('Status:', response.status);
        
        if (response.status === 302 && response.headers.location === '/dashboard') {
            console.log('✓ Login successful with Test1 / 123456');
            console.log('Cookie:', response.headers['set-cookie'][0].substring(0, 50) + '...');
        } else if (response.status === 200) {
            console.log('✗ Login failed - wrong credentials');
        } else {
            console.log('? Unexpected status:', response.status);
        }
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testLogin();
