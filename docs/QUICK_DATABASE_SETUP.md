# Quick Database Setup - Step by Step

## Option 1: MySQL (Recommended for Windows)

### Step 1: Download MySQL
1. Go to: https://dev.mysql.com/downloads/installer/
2. Download **MySQL Installer for Windows** (mysql-installer-web-community)
3. Choose the smaller web installer (about 2MB)

### Step 2: Install MySQL
1. Run the installer
2. Choose **"Developer Default"** setup type
3. Click **Next** through the installation
4. When asked for root password, set a strong password (save it securely)
5. Remember this password! You'll need it later
6. Keep clicking **Next** and **Execute** until installation completes
7. Click **Finish**

### Step 3: Verify MySQL is Running
Open Command Prompt and run:
```bash
mysql --version
```
You should see something like: `mysql Ver 8.0.x`

### Step 4: Create Database
1. Open Command Prompt
2. Login to MySQL:
```bash
mysql -u root -p
```
3. Enter your MySQL root password
4. Create the database:
```sql
CREATE DATABASE attendpro;
```
5. Verify it was created:
```sql
SHOW DATABASES;
```
6. Exit MySQL:
```sql
EXIT;
```

### Step 5: Load Database Schema
1. Navigate to your project folder:
```bash
cd path\to\your\project\new-version
```

2. Load the schema:
```bash
mysql -u root -p attendpro < database/schema.sql
```
3. Enter your password when prompted

4. (Optional) Load sample data:
```bash
mysql -u root -p attendpro < database/sample-data.sql
```

### Step 6: Configure Your Application
1. Copy the example environment file:
```bash
copy .env.example .env
```

2. Edit `.env` file with Notepad and update these lines:
```env
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro
DB_USER=root
DB_PASSWORD=<your-strong-password>
SESSION_SECRET=<generate with: openssl rand -hex 32>
```

### Step 7: Install Dependencies & Run
```bash
npm install
npm start
```

### Step 8: Access Your Application
Open browser and go to: http://localhost:3000

**Login with sample data:**
- Admin: admin@attendpro.com / Admin@123
- Teacher: teacher1@attendpro.com / Teacher@123
- Student: student1@attendpro.com / Student@123

---

## Option 2: Use Demo Mode (No Database Needed)

If you want to test the application immediately without setting up a database:

```bash
npm install
npm run demo
```

Then visit: http://localhost:3000

**Demo Login:**
- Admin: admin / `<set a strong password>`
- Teacher: Configure via admin panel
- Student: Configure via registration

---

## Troubleshooting

### "mysql: command not found"
- MySQL is not installed or not in PATH
- Restart your computer after installation
- Or use full path: `"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"`

### "Access denied for user 'root'"
- Wrong password
- Try resetting MySQL root password

### "Can't connect to MySQL server"
- MySQL service is not running
- Open Services (Win + R, type `services.msc`)
- Find "MySQL80" and click Start

### "Database 'attendpro' doesn't exist"
- You skipped Step 4
- Run: `mysql -u root -p` then `CREATE DATABASE attendpro;`

---

## Quick Commands Reference

```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE attendpro;

# Show databases
SHOW DATABASES;

# Use database
USE attendpro;

# Show tables
SHOW TABLES;

# Exit MySQL
EXIT;
```

---

## Need Help?

1. **Can't install MySQL?** → Use Demo Mode (Option 2)
2. **Installation issues?** → See DBEAVER_SETUP_GUIDE.md for alternative
3. **Still stuck?** → Run demo mode and test the UI first

---

**Estimated Time**: 15-20 minutes for complete setup
