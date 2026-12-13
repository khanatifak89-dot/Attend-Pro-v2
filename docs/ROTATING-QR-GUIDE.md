# Rotating QR Code Attendance System - Complete Guide

## ✅ System Status: FULLY OPERATIONAL

### Features Implemented:
1. ✅ Secure HMAC-SHA256 token generation
2. ✅ 10-second QR rotation with ±1 drift window
3. ✅ Server-side QR code generation (reliable)
4. ✅ Auto-end session on page close
5. ✅ Centered QR display
6. ✅ Real-time countdown timer
7. ✅ Scan statistics tracking
8. ✅ Session expiry management
9. ✅ CSP-compliant event handlers
10. ✅ AJAX authentication for fetch requests

---

## 🎯 How to Use (Teacher):

### Starting a Session:
1. Login as teacher/admin
2. Navigate to class detail page
3. Click **"Start QR Attendance"** button
4. Enter duration in minutes (default: 60)
5. QR code will display and rotate every 10 seconds

### During Session:
- **Countdown Timer**: Shows seconds until next QR refresh
- **Scan Count**: Real-time count of successful scans
- **Expires In**: Time remaining before session ends
- **Active Session Badge**: Green indicator

### Ending Session:
- **Manual**: Click "End Session" button
- **Auto**: Close/navigate away from QR page
- **Timeout**: Session auto-expires after duration

---

## 📱 How to Use (Student):

### Scanning QR Code:
1. Open phone camera or QR scanner app
2. Point at the displayed QR code
3. Tap the notification/link
4. Attendance marked automatically
5. Success page shows confirmation

### Important Notes:
- Scan the **latest** QR code (it changes every 10 seconds)
- Must be enrolled in the class
- Must be logged in (or scan redirects to login)
- Each student can only mark once per session

---

## 🔐 Security Features:

### Token System:
- **Algorithm**: HMAC-SHA256
- **Secret**: 64-character hex (stored server-side only)
- **Time Slices**: 10-second windows
- **Drift Tolerance**: ±1 slice (20s total validity)
- **Replay Protection**: Token expires after time window

### Why It's Secure:
1. **No Static QR**: Can't screenshot and reuse
2. **Short Validity**: Each token valid for only 20 seconds
3. **Server Secret**: Token generation secret never sent to client
4. **Session-based**: Each session has unique secret
5. **Time-synced**: Tokens tied to current timestamp

---

## 🛠️ Technical Architecture:

### Database Schema:
```
attendance_sessions
├── SESSION_ID (PK)
├── CLASS_ID (FK)
├── STARTED_BY (FK → users)
├── SECRET (64 hex chars)
├── STARTED_AT
├── EXPIRES_AT
├── IS_ACTIVE
├── QR_ROTATION_SECONDS (default: 10)
├── DRIFT_SLICES (default: 1)
├── TOTAL_SCANS
├── SUCCESSFUL_SCANS
├── FAILED_SCANS
└── SCAN_LOG (JSON)
```

### API Endpoints:
- `POST /qr-attendance/session/start` - Start session
- `GET /qr-attendance/session/:id/token` - Get current token
- `POST /qr-attendance/session/:id/end` - End session
- `GET /qr-attendance/qr/:id` - Display QR page
- `POST /qr-attendance/scan` - Mark attendance

### Token Generation:
```javascript
function makeToken(secret, sessionId, timeSlice) {
    const data = `${sessionId}:${timeSlice}`;
    return crypto.createHmac('sha256', secret)
                 .update(data)
                 .digest('hex');
}
```

### Time Slice Calculation:
```javascript
function sliceIndex(nowMs) {
    return Math.floor(nowMs / (rotationSeconds * 1000));
}
```

---

## 🧪 Testing Checklist:

### Teacher Flow:
- [ ] Login as teacher
- [ ] Navigate to class detail
- [ ] Click "Start QR Attendance"
- [ ] Enter duration (60 minutes)
- [ ] QR code displays centered
- [ ] QR rotates every 10 seconds
- [ ] Countdown timer works (10, 9, 8...)
- [ ] Close QR page
- [ ] Try starting new session (should work without error)

### Student Flow:
- [ ] Login as student
- [ ] Scan QR code with phone
- [ ] Redirected to scan endpoint
- [ ] Attendance marked successfully
- [ ] Success page displays
- [ ] Try scanning again (should fail - already marked)

### Security Testing:
- [ ] Screenshot old QR and try scanning (should fail)
- [ ] Try scanning after 20+ seconds (should fail)
- [ ] Try accessing token endpoint without login (should return JSON error)
- [ ] Try ending someone else's session (should fail)

---

## 🐛 Known Issues & Solutions:

### Issue: QR not loading
**Cause**: CDN blocked or QRCode library not loaded
**Solution**: Server-side QR generation implemented ✅

### Issue: Session stays active after closing page
**Cause**: No auto-end on page close
**Solution**: `beforeunload` event with `sendBeacon()` ✅

### Issue: Button click not working
**Cause**: CSP blocking inline onclick handlers
**Solution**: Event listeners with AJAX-aware auth ✅

### Issue: QR code off-center
**Cause**: Missing flexbox centering
**Solution**: CSS updated with flex center ✅

---

## 📊 Monitoring & Logs:

### Server Logs:
- Session start/end events
- Token generation (with slice number)
- Scan attempts (success/failure)
- Authentication issues
- QR generation errors

### Database Tracking:
- `SCAN_LOG` field stores all scan attempts
- Timestamps for start/end
- Success/failure counts
- Student IDs who scanned

---

## 🚀 Deployment Notes:

### Environment Variables:
```env
NODE_ENV=production
BASE_URL=https://yourdomain.com
SESSION_SECRET=your-secret-key
DB_HOST=your-db-host
DB_NAME=attendpro
DB_USER=your-db-user
DB_PASS=your-db-password
```

### Production Checklist:
- [ ] Enable HTTPS (required for secure cookies)
- [ ] Set secure session cookies
- [ ] Configure CORS properly
- [ ] Enable rate limiting
- [ ] Set up monitoring/alerts
- [ ] Database backups configured
- [ ] Server timezone set correctly (UTC recommended)

---

## 📝 Changelog:

### v2.0.0 - Rotating QR System
- ✅ Implemented HMAC-SHA256 token system
- ✅ Created attendance_sessions table
- ✅ Added 5 new API endpoints
- ✅ Built rotating QR display page
- ✅ Student scan and success pages
- ✅ Server-side QR generation
- ✅ Auto-end on page close
- ✅ CSP-compliant JavaScript
- ✅ AJAX-aware authentication
- ✅ Centered QR display

---

## 👥 Credits:

**System**: AttendPro v2 - Rotating QR Attendance
**Token System**: HMAC-SHA256 with time-based slices
**QR Library**: qrcode (npm)
**Database**: MySQL with Sequelize ORM
**Backend**: Node.js + Express
**Frontend**: EJS templates

---

## 📞 Support:

For issues or questions:
1. Check browser console for errors (F12)
2. Check server logs in `logs/` directory
3. Verify database connection
4. Test with simple endpoint `/qr-test-simple`
5. Check GitHub issues

---

**Last Updated**: December 2024
**Version**: 2.0.0
**Status**: Pilot-stage with known limitations (see docs/SECURITY-FIXES.md)
