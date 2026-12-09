/**
 * tokens.js - Time-based Rotating Token System
 * 
 * This is the heart of the v2 rotating QR code system.
 * Tokens rotate every SLICE_SECONDS and are validated within a drift window.
 * 
 * @author AttendPro v2
 * @date 2025-01-15
 */

const crypto = require('crypto');

// Configuration
const SLICE_SECONDS = 10; // Token rotates every 10 seconds

/**
 * Calculate the current time slice index
 * 
 * @param {number} nowMs - Current timestamp in milliseconds
 * @returns {number} - Time slice index
 * 
 * @example
 * sliceIndex(1705315200000) → 170531520
 * sliceIndex(1705315209999) → 170531520 (same slice)
 * sliceIndex(1705315210000) → 170531521 (next slice)
 */
function sliceIndex(nowMs) {
    return Math.floor(nowMs / 1000 / SLICE_SECONDS);
}

/**
 * Generate a time-based token using HMAC-SHA256
 * 
 * @param {string} secret - Secret key for HMAC
 * @param {string|number} sessionId - Unique session identifier
 * @param {number} slice - Time slice index
 * @returns {string} - 16-character hex token
 * 
 * @example
 * makeToken('mySecret', 'session123', 170531520) → 'a1b2c3d4e5f67890'
 */
function makeToken(secret, sessionId, slice) {
    // Create input string: "sessionId:slice"
    const input = `${sessionId}:${slice}`;
    
    // Generate HMAC-SHA256
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(input);
    const hash = hmac.digest('hex');
    
    // Return first 16 hex characters
    return hash.substring(0, 16);
}

/**
 * Verify if a token is valid within the drift window
 * 
 * @param {string} secret - Secret key for HMAC
 * @param {string|number} sessionId - Unique session identifier
 * @param {string} token - Token to verify (16 hex chars)
 * @param {number} nowMs - Current timestamp in milliseconds
 * @param {number} drift - Number of time slices to check before/after (default: 1)
 * @returns {boolean} - True if token is valid, false otherwise
 * 
 * @example
 * // Token valid for current slice ± 1 slice (20 seconds window for 10s slices)
 * verifyToken('mySecret', 'session123', 'a1b2c3d4e5f67890', Date.now(), 1)
 * 
 * @security Uses crypto.timingSafeEqual to prevent timing attacks
 */
function verifyToken(secret, sessionId, token, nowMs, drift = 1) {
    // Validate token format
    if (!token || typeof token !== 'string' || token.length !== 16) {
        return false;
    }
    
    // Convert token to Buffer for timing-safe comparison
    const tokenBuffer = Buffer.from(token, 'hex');
    
    // Check if token length is exactly 8 bytes (16 hex chars)
    if (tokenBuffer.length !== 8) {
        return false;
    }
    
    // Get current slice
    const currentSlice = sliceIndex(nowMs);
    
    // Check tokens within drift window: [currentSlice - drift, currentSlice + drift]
    for (let i = -drift; i <= drift; i++) {
        const sliceToCheck = currentSlice + i;
        const validToken = makeToken(secret, sessionId, sliceToCheck);
        const validTokenBuffer = Buffer.from(validToken, 'hex');
        
        // Timing-safe comparison to prevent timing attacks
        try {
            if (crypto.timingSafeEqual(tokenBuffer, validTokenBuffer)) {
                return true;
            }
        } catch (error) {
            // timingSafeEqual throws if buffers are different lengths
            // This should not happen due to our validation above
            continue;
        }
    }
    
    // Token not valid in any slice within drift window
    return false;
}

// Export functions
module.exports = {
    SLICE_SECONDS,
    sliceIndex,
    makeToken,
    verifyToken
};
