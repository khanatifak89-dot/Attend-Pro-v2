# Environment Configuration Guide

Complete guide for configuring your `.env` file for AttendPro Enhanced.

---

## 🚀 Quick Setup

### Step 1: Copy Template

```bash
cp .env.example .env
```

### Step 2: Edit Configuration

Open `.env` in your text editor and update the values.

---

## 📋 Configuration Sections

### 1. Server Configuration

```env
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000
```

**PORT:** Port number for the server (default: 3000)  
**NODE_ENV:** Environment (development, production, test)  
**BASE_URL:** Full URL of your application

---

### 2. Database Configuration (Required)

#### For MySQL:

```env
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro_enhanced
DB_USER=root
DB_PASSWORD=your_mysql_password
```

#### For PostgreSQL:

```env
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=attendpro_enhanced
DB_USER=postgres
DB_PASSWORD=your_postgres_password
```

#### For SQL Server:

```env
DB_TYPE=mssql
DB_HOST=localhost
DB_PORT=1433
DB_NAME=attendpro_enhanced
DB_USER=sa
DB_PASSWORD=your_sqlserver_password
```

#### For MariaDB:

```env
DB_TYPE=mariadb
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro_enhanced
DB_USER=root
DB_PASSWORD=your_mariadb_password
```

**Important:** Make sure the database exists before starting the server!

---

### 3. Session Configuration (Required)

```env
SESSION_SECRET=your-super-secret-session-key-change-this-in-production
SESSION_TIMEOUT=86400000
```

**SESSION_SECRET:** Random string for session encryption (CHANGE THIS!)  
**SESSION_TIMEOUT:** Session duration in milliseconds (86400000 = 24 hours)

**Generate a secure secret:**
```bash
# On Linux/Mac:
openssl rand -base64 32

# On Windows PowerShell:
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

---

### 4. Email Configuration (Optional)

```env
EMAIL_ENABLED=true
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=AttendPro <noreply@attendpro.com>
```

#### Gmail Setup:

1. Enable 2-Factor Authentication
2. Generate App Password: https://myaccount.google.com/apppasswords
3. Use App Password in `EMAIL_PASSWORD`

#### Other Email Providers:

**Outlook/Hotmail:**
```env
EMAIL_HOST=smtp-mail.outlook.com
EMAIL_PORT=587
```

**Yahoo:**
```env
EMAIL_HOST=smtp.mail.yahoo.com
EMAIL_PORT=587
```

**Custom SMTP:**
```env
EMAIL_HOST=your-smtp-server.com
EMAIL_PORT=587
EMAIL_SECURE=true
```

---

### 5. Features Toggle

```env
ENABLE_REGISTRATION=true
ENABLE_EMAIL_NOTIFICATIONS=false
ENABLE_GEOLOCATION=true
ENABLE_ANALYTICS=true
ENABLE_QR_ATTENDANCE=true
ENABLE_LEAVE_MANAGEMENT=true
```

**ENABLE_REGISTRATION:** Allow new user registration  
**ENABLE_EMAIL_NOTIFICATIONS:** Send email alerts  
**ENABLE_GEOLOCATION:** Track attendance location  
**ENABLE_ANALYTICS:** Show analytics dashboard  
**ENABLE_QR_ATTENDANCE:** QR code attendance marking  
**ENABLE_LEAVE_MANAGEMENT:** Leave request system

---

### 6. Attendance Policy

```env
MINIMUM_ATTENDANCE_PERCENTAGE=75
ATTENDANCE_WARNING_THRESHOLD=80
AUTO_MARK_ABSENT=true
GRACE_PERIOD_MINUTES=15
```

**MINIMUM_ATTENDANCE_PERCENTAGE:** Required attendance %  
**ATTENDANCE_WARNING_THRESHOLD:** Warning threshold %  
**AUTO_MARK_ABSENT:** Auto-mark absent if not marked  
**GRACE_PERIOD_MINUTES:** Late marking grace period

---

### 7. Security Settings

```env
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION=900000
ENABLE_TWO_FACTOR=false
PASSWORD_MIN_LENGTH=6
SESSION_COOKIE_SECURE=false
```

**MAX_LOGIN_ATTEMPTS:** Failed login attempts before lockout  
**LOCKOUT_DURATION:** Lockout duration in ms (900000 = 15 min)  
**ENABLE_TWO_FACTOR:** Enable 2FA (future feature)  
**PASSWORD_MIN_LENGTH:** Minimum password length  
**SESSION_COOKIE_SECURE:** Use HTTPS only (set true in production)

---

### 8. File Upload Settings

```env
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=image/jpeg,image/png,application/pdf
UPLOAD_PATH=./uploads
```

**MAX_FILE_SIZE:** Max file size in bytes (5242880 = 5MB)  
**ALLOWED_FILE_TYPES:** Comma-separated MIME types  
**UPLOAD_PATH:** Directory for uploaded files

---

### 9. Geolocation Settings (Optional)

```env
CAMPUS_LATITUDE=0.0
CAMPUS_LONGITUDE=0.0
CAMPUS_RADIUS_METERS=500
ENABLE_LOCATION_VERIFICATION=true
```

**How to get coordinates:**
1. Open Google Maps
2. Right-click your campus location
3. Click on coordinates to copy
4. Paste in CAMPUS_LATITUDE and CAMPUS_LONGITUDE

**CAMPUS_RADIUS_METERS:** Allowed distance from campus center

---

### 10. QR Code Settings

```env
QR_CODE_EXPIRY_MINUTES=5
QR_CODE_SIZE=300
```

**QR_CODE_EXPIRY_MINUTES:** QR code validity duration  
**QR_CODE_SIZE:** QR code image size in pixels

---

### 11. Logging

```env
LOG_LEVEL=info
LOG_FILE_PATH=./logs
ENABLE_AUDIT_LOG=true
```

**LOG_LEVEL:** debug, info, warn, error  
**LOG_FILE_PATH:** Directory for log files  
**ENABLE_AUDIT_LOG:** Track user actions

---

### 12. Rate Limiting

```env
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**RATE_LIMIT_WINDOW_MS:** Time window in ms (900000 = 15 min)  
**RATE_LIMIT_MAX_REQUESTS:** Max requests per window

---

## 🎯 Configuration Examples

### Development Setup (Local)

```env
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000

DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro_dev
DB_USER=root
DB_PASSWORD=<your-db-password>

SESSION_SECRET=dev-secret-key-change-in-production
EMAIL_ENABLED=false
ENABLE_REGISTRATION=true
```

### Production Setup

```env
PORT=80
NODE_ENV=production
BASE_URL=https://attendpro.yourdomain.com

DB_TYPE=mysql
DB_HOST=db.yourdomain.com
DB_PORT=3306
DB_NAME=attendpro_prod
DB_USER=attendpro_user
DB_PASSWORD=<generate-strong-password>

SESSION_SECRET=very-long-random-secure-key-generated-with-openssl
SESSION_COOKIE_SECURE=true
EMAIL_ENABLED=true
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=notifications@yourdomain.com
EMAIL_PASSWORD=app-specific-password
```

### Testing Setup

```env
PORT=3001
NODE_ENV=test
BASE_URL=http://localhost:3001

DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro_test
DB_USER=root
DB_PASSWORD=<your-db-password>

SESSION_SECRET=<generate with: openssl rand -hex 32>
EMAIL_ENABLED=false
```

---

## ✅ Validation Checklist

Before starting the server, verify:

- [ ] `.env` file exists in project root
- [ ] Database credentials are correct
- [ ] Database exists and is accessible
- [ ] SESSION_SECRET is changed from default
- [ ] PORT is not in use
- [ ] Email credentials are valid (if enabled)
- [ ] File paths exist (logs, uploads)

---

## 🔍 Testing Configuration

### Test Database Connection

```bash
# MySQL
mysql -h localhost -u root -p -e "USE attendpro_enhanced;"

# PostgreSQL
psql -h localhost -U postgres -d attendpro_enhanced -c "\dt"
```

### Test Email Configuration

The application will send a test email on startup if `EMAIL_ENABLED=true`.

---

## 🛠️ Troubleshooting

### Cannot Connect to Database

**Error:** `ECONNREFUSED` or `Access denied`

**Solutions:**
1. Check if database server is running
2. Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD
3. Ensure database exists
4. Check firewall settings
5. Verify user has permissions

### Session Issues

**Error:** Session not persisting

**Solutions:**
1. Check SESSION_SECRET is set
2. Verify cookies are enabled in browser
3. Check SESSION_TIMEOUT value
4. Clear browser cookies

### Email Not Sending

**Error:** Email delivery fails

**Solutions:**
1. Verify EMAIL_ENABLED=true
2. Check email credentials
3. For Gmail, use App Password
4. Check EMAIL_HOST and EMAIL_PORT
5. Verify firewall allows SMTP

### Port Already in Use

**Error:** `EADDRINUSE`

**Solutions:**
1. Change PORT in .env
2. Kill process using the port:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F
   
   # Linux/Mac
   lsof -ti:3000 | xargs kill
   ```

---

## 🔐 Security Best Practices

### Production Checklist:

- [ ] Change SESSION_SECRET to random string
- [ ] Use strong database password
- [ ] Set SESSION_COOKIE_SECURE=true (HTTPS)
- [ ] Enable rate limiting
- [ ] Set appropriate MAX_LOGIN_ATTEMPTS
- [ ] Use environment-specific .env files
- [ ] Never commit .env to version control
- [ ] Restrict database user permissions
- [ ] Enable ENABLE_AUDIT_LOG
- [ ] Use HTTPS (BASE_URL with https://)

---

## 📝 Environment Variables Priority

Configuration is loaded in this order:

1. `.env` file (highest priority)
2. System environment variables
3. Default values in code

**Note:** System environment variables override `.env` file values.

---

## 🎯 Quick Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| PORT | No | 3000 | Server port |
| DB_TYPE | Yes | - | Database type |
| DB_HOST | Yes | - | Database host |
| DB_NAME | Yes | - | Database name |
| DB_USER | Yes | - | Database user |
| DB_PASSWORD | Yes | - | Database password |
| SESSION_SECRET | Yes | - | Session encryption key |

---

**Need help?** See [DBEAVER_SETUP_GUIDE.md](DBEAVER_SETUP_GUIDE.md) for database setup.

**Version:** 2.0.0  
**Last Updated:** 2024
