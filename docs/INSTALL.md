# 📦 Installation Guide

Quick installation guide for AttendPro Enhanced.

---

## 🚀 Quick Install (5 Minutes)

### Step 1: Install Dependencies
```bash
cd new-version
npm install
```

### Step 2: Choose Your Mode

#### Option A: Demo Mode (No Database)
```bash
npm run demo
```
Visit http://localhost:3000

**Demo Credentials:**
- Admin: `admin` / `<set a strong password>`
- Teacher: Configure via admin panel
- Student: Configure via registration

#### Option B: Production Mode (With Database)
Continue to Step 3 below.

---

## 🗄️ Production Installation

### Step 3: Install Database

#### For MySQL:
```bash
# Install MySQL (if not installed)
# Windows: Download from mysql.com
# Mac: brew install mysql
# Linux: sudo apt install mysql-server

# Start MySQL service
# Windows: Services → MySQL → Start
# Mac: brew services start mysql
# Linux: sudo systemctl start mysql
```

#### For PostgreSQL:
```bash
# Install PostgreSQL (if not installed)
# Windows: Download from postgresql.org
# Mac: brew install postgresql
# Linux: sudo apt install postgresql

# Start PostgreSQL service
# Windows: Services → PostgreSQL → Start
# Mac: brew services start postgresql
# Linux: sudo systemctl start postgresql
```

### Step 4: Create Database

#### Using DBeaver (Recommended):
1. Download DBeaver from https://dbeaver.io/
2. Install and open DBeaver
3. Create new connection (MySQL or PostgreSQL)
4. Connect to your database server
5. Create new database: `CREATE DATABASE attendpro;`
6. Open `database/schema.sql` and execute
7. (Optional) Open `database/sample-data.sql` and execute

#### Using Command Line:

**MySQL:**
```bash
mysql -u root -p
CREATE DATABASE attendpro;
USE attendpro;
SOURCE database/schema.sql;
SOURCE database/sample-data.sql;  # Optional
EXIT;
```

**PostgreSQL:**
```bash
psql -U postgres
CREATE DATABASE attendpro;
\c attendpro
\i database/schema.sql
\i database/sample-data.sql  # Optional
\q
```

### Step 5: Configure Environment

```bash
# Copy example config
cp .env.example .env

# Edit .env file with your settings
```

**Minimum required settings:**
```env
# Database
DB_TYPE=mysql          # or postgres
DB_HOST=localhost
DB_PORT=3306          # or 5432 for postgres
DB_NAME=attendpro
DB_USER=root          # your database user
DB_PASSWORD=your_password

# Session
SESSION_SECRET=change-this-to-random-string

# Server
PORT=3000
BASE_URL=http://localhost:3000
```

### Step 6: Start Application

```bash
# Production mode
npm start

# Or development mode (with auto-reload)
npm run dev
```

### Step 7: Access Application

Open browser and visit: http://localhost:3000

**First Time Setup:**
1. Register a new account (if ENABLE_REGISTRATION=true)
2. Or use sample data credentials (if you loaded sample-data.sql)

---

## 🔧 Configuration Options

### Database Types
Set `DB_TYPE` in `.env`:
- `mysql` - MySQL/MariaDB
- `postgres` - PostgreSQL
- `mssql` - Microsoft SQL Server

### Common Settings
```env
# Enable user registration
ENABLE_REGISTRATION=true

# Minimum attendance percentage
MINIMUM_ATTENDANCE_PERCENTAGE=75

# Session timeout (milliseconds)
SESSION_TIMEOUT=3600000

# Environment
NODE_ENV=development  # or production
```

See [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md) for all options.

---

## 🧪 Verify Installation

### Check Server
```bash
# Server should start without errors
npm start

# You should see:
# ✅ Database connected successfully
# 🚀 Server running on port 3000
```

### Check Database
```bash
# In DBeaver or command line, verify tables exist:
SHOW TABLES;  # MySQL
\dt           # PostgreSQL

# Should show 11 tables:
# users, classes, students, attendance, leave_requests,
# notifications, announcements, audit_logs, sessions, etc.
```

### Check Application
1. Visit http://localhost:3000
2. Login page should load
3. Try logging in or registering
4. Dashboard should display

---

## 🆘 Troubleshooting

### "Cannot connect to database"
```bash
# Check database is running
# MySQL: sudo systemctl status mysql
# PostgreSQL: sudo systemctl status postgresql

# Check credentials in .env
# Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD

# Test connection manually
# MySQL: mysql -u root -p
# PostgreSQL: psql -U postgres
```

### "Module not found"
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### "Tables don't exist"
```bash
# Run schema again
# In DBeaver: Open database/schema.sql and execute
# Or use command line as shown in Step 4
```

### "Port already in use"
```bash
# Change PORT in .env
PORT=3001

# Or kill process using port 3000
# Windows: netstat -ano | findstr :3000
#          taskkill /PID <PID> /F
# Mac/Linux: lsof -ti:3000 | xargs kill
```

---

## 📚 Next Steps

After installation:
1. Read [START_HERE_FIRST.md](./START_HERE_FIRST.md)
2. Test all features
3. Customize for your needs
4. Deploy to production

---

## 🚀 Production Deployment

### Additional Steps for Production:

1. **Set Environment**
```env
NODE_ENV=production
```

2. **Use Strong Secrets**
```env
SESSION_SECRET=generate-long-random-string-here
```

3. **Setup Process Manager**
```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name attendpro

# Auto-start on reboot
pm2 startup
pm2 save
```

4. **Setup Reverse Proxy (Nginx)**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

5. **Enable HTTPS**
```bash
# Using Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

6. **Setup Database Backups**
```bash
# MySQL backup script
mysqldump -u root -p attendpro > backup.sql

# PostgreSQL backup script
pg_dump -U postgres attendpro > backup.sql

# Add to cron for daily backups
0 2 * * * /path/to/backup-script.sh
```

---

## ✅ Installation Complete!

Your AttendPro Enhanced system is now installed and ready to use.

**Quick Links:**
- [START_HERE_FIRST.md](./START_HERE_FIRST.md) - Getting started
- [README.md](./README.md) - Full documentation
- [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md) - Configuration guide

**Need Help?**
- Check [FINAL_SUMMARY.md](./FINAL_SUMMARY.md)
- Review [DBEAVER_SETUP_GUIDE.md](./DBEAVER_SETUP_GUIDE.md)
- See troubleshooting section above

---

**Installation Time**: 5-15 minutes
**Difficulty**: Easy
**Support**: Full documentation available
