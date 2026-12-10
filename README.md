# AttendPro v2 - Rotating QR Code Attendance System

A secure, production-ready attendance management system with rotating QR codes that change every 10 seconds to prevent screenshot sharing and proxy attendance.

## 🔐 Security Architecture

### Rotating QR Tokens
- **HMAC-SHA256** signed tokens
- **10-second rotation** prevents QR screenshot reuse
- **±1 drift tolerance** (20-second validity window)
- **Server-side generation** prevents client tampering
- **Heartbeat-based sessions** auto-expire after 45 seconds of inactivity

### Access Control
- **Role-based permissions**: Only class owner/HOD/admin can start sessions
- **Enrollment verification**: Only enrolled students can mark attendance
- **Rate limiting**: 10 scans per minute per user (prevents spam)
- **Atomic operations**: Race-condition-safe counter updates

### Known Limitations
- ⚠️ **No geolocation**: Vulnerable to relay attacks within 20-second window
- ⚠️ **No device binding**: Students can use multiple devices
- ⚠️ **No offline support**: Requires network connectivity
- See [docs/SECURITY-FIXES.md](docs/SECURITY-FIXES.md) for complete threat model

## 🚀 Quick Start

### Prerequisites
- Node.js 14+
- MySQL 5.7+ / PostgreSQL 12+ / MariaDB 10.3+
- DBeaver or similar SQL client (for setup)

### Installation

1. **Clone & Install**
```bash
git clone <repository-url>
cd AttendPro-v2
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
```

Edit `.env` with your settings:
```env
# Generate strong secrets!
# SESSION_SECRET: openssl rand -hex 32
# DB_PASSWORD: Use strong password, not "root123"

DB_TYPE=mysql
DB_HOST=localhost
DB_NAME=attendpro
DB_USER=your_user
DB_PASSWORD=CHANGE_ME

SESSION_SECRET=CHANGE_ME_GENERATE_WITH_OPENSSL
```

**⚠️ SECURITY WARNING**: Never use example passwords (`root123`, `my-secret-key`) in production!

3. **Setup Database**
```bash
# Run schema
mysql -u root -p attendpro < database/schema.sql

# Run migrations
node utils/add-heartbeat-column.js
node utils/create-scan-logs-table.js
```

4. **Start Server**
```bash
node server.js
```

Visit `http://localhost:3000`

## 📖 How It Works

### For Teachers

1. **Start Session**: Click "Start QR Attendance" on class detail page
2. **Display QR**: Rotating QR code updates every 10 seconds
3. **Monitor**: See real-time scan counts (total/successful/failed)
4. **End Session**: Click "End Session" or close browser (auto-expires in 45s)

### For Students

1. **Scan QR**: Use mobile camera to scan displayed QR code
2. **Automatic Verification**:
   - Token validated (20-second window)
   - Enrollment checked
   - Duplicate detection
   - Rate limiting applied
3. **Instant Feedback**: Success/error message shown

### Token Flow

```
Teacher Device                Server                    Student Device
     |                          |                             |
     |-- Start Session -------->|                             |
     |<-- Session ID, Secret ---|                             |
     |                          |                             |
     |-- Poll /token (10s) ---->|                             |
     |<-- QR Code + Token ------|                             |
     |   (updates heartbeat)    |                             |
     |                          |                             |
     |                          |<-- Scan QR (token) ---------|
     |                          |    - Verify HMAC            |
     |                          |    - Check enrollment       |
     |                          |    - Mark attendance        |
     |                          |--- Success/Error ---------->|
```

## 🗄️ Database Schema

**Core Tables:**
- `attendance_sessions` - Active QR sessions with secrets
- `scan_logs` - Audit trail of all scan attempts
- `attendance` - Marked attendance records
- `students` - Enrollment roster
- `users` - Authentication

**Key Fields:**
- `LAST_SEEN_AT` - Heartbeat timestamp (45s timeout)
- `MARKING_METHOD` - Tracks QR vs manual attendance
- `LECTURES` - Supports multi-hour classes

See [SQL_DATABASE_SUMMARY.md](SQL_DATABASE_SUMMARY.md) for complete schema.

## 🧪 Testing

### Timezone Test (Bug A Fixed)
```bash
node utils/test-timezone.js
# Verifies 7 PM IST stays on same day
```

### Security Checks
```bash
# 1. Teacher ownership
curl -X POST http://localhost:3000/qr-attendance/session/start \
  -H "Cookie: teacher2_session" \
  -d '{"classId": 1}'
# Expected: 403 Forbidden

# 2. Unenrolled student scan
curl -X POST http://localhost:3000/qr-attendance/scan \
  -H "Cookie: student_session" \
  -d '{"sessionId": 1, "token": "..."}'
# Expected: 403 "not enrolled"

# 3. Duplicate scan
# Scan twice with same student → 400 "already marked" (not 500)

# 4. Rate limit
# 11 scans in <1 minute → 429 "Too many requests"
```

## 📂 Project Structure

```
AttendPro-v2/
├── server.js              # Entry point (sets TZ=Asia/Kolkata)
├── routes/
│   └── qr-attendance.js   # QR session endpoints
├── models/
│   ├── AttendanceSession.js  # Session model with isActive()
│   └── ScanLog.js            # Scan audit trail
├── utils/
│   ├── tokens.js          # HMAC-SHA256 token generation
│   └── add-heartbeat-column.js  # Migration
├── docs/                  # Documentation
│   ├── SECURITY-FIXES.md  # Security audit + fixes
│   └── ROTATING-QR-GUIDE.md   # User guide
└── database/
    └── schema.sql         # Database schema
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DB_TYPE` | Database type | `mysql`, `postgres` |
| `SESSION_SECRET` | Session signing key | Generate with `openssl rand -hex 32` |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `production`, `development` |

### Timezone

Application hardcoded to **IST (Asia/Kolkata)**:
- `process.env.TZ` set in `server.js` (first line)
- Sequelize `timezone: '+05:30'` in `config/database.js`
- Attendance day boundaries follow IST (not UTC)

## 🐛 Known Issues & Workarounds

### Issue: Session stays active after browser crash
**Workaround**: Heartbeat timeout auto-expires in 45 seconds

### Issue: Multiple students on same WiFi IP
**Solution**: Rate limiting uses `userId`, not IP

### Issue: Student scans before midnight, attendance goes to wrong day
**Fixed**: Now uses IST timezone (see [commit 9c23ab2](https://github.com/...))

## 📚 Documentation

- [INSTALL.md](INSTALL.md) - Detailed installation guide
- [docs/SECURITY-FIXES.md](docs/SECURITY-FIXES.md) - Security audit report
- [docs/ROTATING-QR-GUIDE.md](docs/ROTATING-QR-GUIDE.md) - User manual
- [DBEAVER_SETUP_GUIDE.md](DBEAVER_SETUP_GUIDE.md) - Database GUI setup
- [ENV_CONFIGURATION.md](ENV_CONFIGURATION.md) - All config options

## 🤝 Contributing

This is an educational project demonstrating secure QR-based attendance.

**Key Commits:**
- `9481d02` - Atomic counters + scan_logs table
- `8132cbd` - Rate limiting per user
- `9c23ab2` - Timezone double-shift fix
- `eecd59e` - Authorization before heartbeat
- `31ffae7` - MARKING_METHOD field fix

## ⚖️ License

MIT License - See LICENSE file

## 🙏 Acknowledgments

Built with:
- Express.js, Sequelize, QRCode.js
- HMAC-SHA256 for token signing
- MySQL for data persistence

---

**Production Checklist:**
- [ ] Change all passwords in `.env`
- [ ] Generate `SESSION_SECRET` with `openssl rand -hex 32`
- [ ] Enable HTTPS
- [ ] Set `NODE_ENV=production`
- [ ] Configure firewall
- [ ] Setup database backups
- [ ] Review [docs/SECURITY-FIXES.md](docs/SECURITY-FIXES.md) limitations
