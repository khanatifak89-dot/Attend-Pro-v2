# DBeaver Setup Guide - AttendPro Enhanced

Complete guide for setting up AttendPro Enhanced with SQL database using DBeaver.

---

## 📋 Prerequisites

1. **DBeaver** - Download from https://dbeaver.io/download/
2. **Database Server** - Choose one:
   - MySQL 8.0+ (Recommended)
   - PostgreSQL 12+
   - SQL Server 2019+
   - MariaDB 10.5+

3. **Node.js** 14+ - For running the application

---

## 🚀 Part 1: Database Setup in DBeaver

### Step 1: Install and Open DBeaver

1. Download DBeaver Community Edition
2. Install and launch DBeaver
3. You'll see the main window with database navigator

### Step 2: Create Database Connection

#### For MySQL:

1. Click **Database** → **New Database Connection**
2. Select **MySQL** from the list
3. Click **Next**

4. **Connection Settings:**
   ```
   Host: localhost
   Port: 3306
   Database: (leave empty for now)
   Username: root
   Password: your_mysql_password
   ```

5. Click **Test Connection**
   - If prompted, download MySQL driver
   - Connection should succeed

6. Click **Finish**

#### For PostgreSQL:

1. Click **Database** → **New Database Connection**
2. Select **PostgreSQL**
3. Click **Next**

4. **Connection Settings:**
   ```
   Host: localhost
   Port: 5432
   Database: postgres
   Username: postgres
   Password: your_postgres_password
   ```

5. Click **Test Connection** → **Finish**

### Step 3: Create Database

1. In **Database Navigator**, right-click your connection
2. Select **SQL Editor** → **New SQL Script**

3. **For MySQL, run:**
   ```sql
   CREATE DATABASE attendpro_enhanced 
   CHARACTER SET utf8mb4 
   COLLATE utf8mb4_unicode_ci;
   ```

4. **For PostgreSQL, run:**
   ```sql
   CREATE DATABASE attendpro_enhanced 
   WITH ENCODING 'UTF8';
   ```

5. Click **Execute SQL Statement** (Ctrl+Enter)
6. You should see "Query executed successfully"

### Step 4: Import Schema

1. Right-click **attendpro_enhanced** database
2. Select **Connect**
3. Open **SQL Editor** → **Open SQL Script**
4. Navigate to: `new-version/database/schema.sql`
5. Click **Open**

6. **Execute the script:**
   - Click **Execute SQL Script** (Ctrl+Alt+X)
   - Or select all (Ctrl+A) and Execute (Ctrl+Enter)

7. **Verify tables created:**
   - Expand **attendpro_enhanced** → **Tables**
   - You should see 11 tables:
     - users
     - classes
     - class_teachers
     - students
     - attendance
     - leave_requests
     - notifications
     - announcements
     - announcement_reads
     - audit_logs
     - qr_codes

### Step 5: Import Sample Data (Optional)

1. Open new SQL Editor
2. Open: `new-version/database/sample-data.sql`
3. Execute the script
4. Verify data:
   ```sql
   SELECT * FROM users;
   SELECT * FROM classes;
   SELECT * FROM students;
   ```

---

## 🔧 Part 2: Configure Application

### Step 1: Update Environment Variables

Edit `new-version/.env`:

**For MySQL:**
```env
# Database Configuration
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=attendpro_enhanced
DB_USER=root
DB_PASSWORD=your_mysql_password

# Server Configuration
PORT=3000
NODE_ENV=development
BASE_URL=http://localhost:3000

# Session
SESSION_SECRET=change-this-to-random-secret

# Features
ENABLE_REGISTRATION=true
MINIMUM_ATTENDANCE_PERCENTAGE=75
```

**For PostgreSQL:**
```env
# Database Configuration
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=attendpro_enhanced
DB_USER=postgres
DB_PASSWORD=your_postgres_password

# Other settings same as above
```

### Step 2: Install Sequelize (SQL ORM)

The application needs to be updated to use Sequelize instead of Mongoose.

```bash
cd new-version
npm install sequelize mysql2
# OR for PostgreSQL:
# npm install sequelize pg pg-hstore
```

---

## 📊 Part 3: Using DBeaver

### Viewing Data

1. **Browse Tables:**
   - Expand database → Tables
   - Double-click any table to view data

2. **Run Queries:**
   - Open SQL Editor (F3)
   - Write query:
     ```sql
     SELECT * FROM students WHERE attendance_percentage < 75;
     ```
   - Execute (Ctrl+Enter)

3. **Edit Data:**
   - Double-click table
   - Click on cell to edit
   - Click **Save** (Ctrl+S)

### Common Queries

#### View All Users
```sql
SELECT id, username, full_name, role, email, is_active 
FROM users 
ORDER BY role, full_name;
```

#### View Class Statistics
```sql
SELECT * FROM v_class_attendance_stats;
```

#### Find Defaulters
```sql
SELECT 
    s.roll_number,
    s.full_name,
    c.class_name,
    s.attendance_percentage
FROM students s
JOIN classes c ON s.class_id = c.id
WHERE s.attendance_percentage < 75
ORDER BY s.attendance_percentage ASC;
```

#### Recent Attendance
```sql
SELECT * FROM v_daily_attendance
WHERE date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
ORDER BY date DESC, class_name;
```

#### Student Attendance Detail
```sql
SELECT 
    a.date,
    c.class_name,
    a.status,
    a.marking_method,
    u.full_name AS marked_by
FROM attendance a
JOIN classes c ON a.class_id = c.id
JOIN users u ON a.marked_by = u.id
WHERE a.student_id = 1
ORDER BY a.date DESC;
```

### Exporting Data

1. **Export to Excel/CSV:**
   - Run your query
   - Right-click result set
   - Select **Export Data**
   - Choose format (Excel, CSV, etc.)
   - Click **Next** → **Finish**

2. **Export Database:**
   - Right-click database
   - Select **Tools** → **Backup**
   - Choose location and format
   - Click **Start**

### Importing Data

1. **Import from Excel/CSV:**
   - Right-click table
   - Select **Import Data**
   - Choose file
   - Map columns
   - Click **Start**

---

## 🔐 Part 4: User Management

### Create Admin User

```sql
-- Password: Set a strong password (bcrypt hash)
-- Generate hash using: node -e "console.log(require('bcrypt').hashSync('your-password', 10))"
INSERT INTO users (username, password, full_name, email, role, department, is_active)
VALUES (
    'admin',
    '<bcrypt-hash-of-your-password>',
    'System Administrator',
    'admin@attendpro.com',
    'admin',
    'Administration',
    TRUE
);
```

### Change User Role

```sql
UPDATE users 
SET role = 'admin' 
WHERE username = 'someuser';
```

### Reset Password

```sql
-- Set password to: newpassword123
UPDATE users 
SET password = '$2b$10$newHashHere...' 
WHERE username = 'username';
```

### Deactivate User

```sql
UPDATE users 
SET is_active = FALSE 
WHERE username = 'username';
```

---

## 📈 Part 5: Maintenance Tasks

### Backup Database

**In DBeaver:**
1. Right-click database
2. **Tools** → **Backup**
3. Choose location
4. Click **Start**

**Command Line (MySQL):**
```bash
mysqldump -u root -p attendpro_enhanced > backup.sql
```

**Command Line (PostgreSQL):**
```bash
pg_dump -U postgres attendpro_enhanced > backup.sql
```

### Restore Database

**In DBeaver:**
1. Right-click database
2. **Tools** → **Restore**
3. Select backup file
4. Click **Start**

**Command Line (MySQL):**
```bash
mysql -u root -p attendpro_enhanced < backup.sql
```

**Command Line (PostgreSQL):**
```bash
psql -U postgres attendpro_enhanced < backup.sql
```

### Clean Old Data

```sql
-- Delete old notifications (older than 30 days)
DELETE FROM notifications 
WHERE created_at < DATE_SUB(NOW(), INTERVAL 30 DAY);

-- Delete old audit logs (older than 90 days)
DELETE FROM audit_logs 
WHERE timestamp < DATE_SUB(NOW(), INTERVAL 90 DAY);
```

### Optimize Tables

**MySQL:**
```sql
OPTIMIZE TABLE users, classes, students, attendance;
```

**PostgreSQL:**
```sql
VACUUM ANALYZE users;
VACUUM ANALYZE classes;
VACUUM ANALYZE students;
VACUUM ANALYZE attendance;
```

---

## 🔍 Part 6: Monitoring & Analytics

### Database Size

**MySQL:**
```sql
SELECT 
    table_name,
    ROUND(((data_length + index_length) / 1024 / 1024), 2) AS size_mb
FROM information_schema.TABLES
WHERE table_schema = 'attendpro_enhanced'
ORDER BY (data_length + index_length) DESC;
```

**PostgreSQL:**
```sql
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

### Table Row Counts

```sql
SELECT 
    'users' AS table_name, COUNT(*) AS rows FROM users
UNION ALL
SELECT 'classes', COUNT(*) FROM classes
UNION ALL
SELECT 'students', COUNT(*) FROM students
UNION ALL
SELECT 'attendance', COUNT(*) FROM attendance
UNION ALL
SELECT 'leave_requests', COUNT(*) FROM leave_requests
UNION ALL
SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL
SELECT 'announcements', COUNT(*) FROM announcements;
```

### Index Usage

**MySQL:**
```sql
SELECT 
    table_name,
    index_name,
    cardinality
FROM information_schema.STATISTICS
WHERE table_schema = 'attendpro_enhanced'
ORDER BY table_name, index_name;
```

---

## 🛠️ Part 7: Troubleshooting

### Connection Issues

**Problem:** Cannot connect to database

**Solutions:**
1. Check if database server is running
2. Verify host, port, username, password
3. Check firewall settings
4. Test connection in DBeaver

### Import Errors

**Problem:** Error importing schema.sql

**Solutions:**
1. Check SQL syntax for your database type
2. Run script section by section
3. Check for existing tables (drop if needed)
4. Verify user permissions

### Performance Issues

**Problem:** Slow queries

**Solutions:**
1. Check indexes exist:
   ```sql
   SHOW INDEX FROM students;
   ```
2. Analyze query performance:
   ```sql
   EXPLAIN SELECT * FROM students WHERE attendance_percentage < 75;
   ```
3. Optimize tables (see Maintenance section)

### Data Integrity

**Problem:** Inconsistent data

**Solutions:**
1. Run integrity checks:
   ```sql
   -- Check orphaned students
   SELECT * FROM students s
   LEFT JOIN classes c ON s.class_id = c.id
   WHERE c.id IS NULL;
   
   -- Check orphaned attendance
   SELECT * FROM attendance a
   LEFT JOIN students s ON a.student_id = s.id
   WHERE s.id IS NULL;
   ```

2. Fix inconsistencies:
   ```sql
   -- Delete orphaned records
   DELETE FROM students WHERE class_id NOT IN (SELECT id FROM classes);
   ```

---

## 📚 Part 8: Advanced Features

### Creating Custom Views

```sql
CREATE VIEW v_student_performance AS
SELECT 
    s.id,
    s.roll_number,
    s.full_name,
    c.class_name,
    s.attendance_percentage,
    COUNT(lr.id) AS leave_requests,
    SUM(CASE WHEN lr.status = 'approved' THEN 1 ELSE 0 END) AS approved_leaves
FROM students s
JOIN classes c ON s.class_id = c.id
LEFT JOIN leave_requests lr ON s.id = lr.student_id
GROUP BY s.id, s.roll_number, s.full_name, c.class_name, s.attendance_percentage;
```

### Creating Stored Procedures

```sql
DELIMITER //
CREATE PROCEDURE get_class_defaulters(IN p_class_id INT, IN p_threshold DECIMAL(5,2))
BEGIN
    SELECT 
        s.roll_number,
        s.full_name,
        s.attendance_percentage
    FROM students s
    WHERE s.class_id = p_class_id 
    AND s.attendance_percentage < p_threshold
    ORDER BY s.attendance_percentage ASC;
END //
DELIMITER ;

-- Usage:
CALL get_class_defaulters(1, 75.00);
```

### Scheduling Tasks

Use DBeaver's Task Scheduler:
1. **Tools** → **Task Scheduler**
2. Create new task
3. Set schedule (daily, weekly, etc.)
4. Add SQL script (backup, cleanup, etc.)

---

## ✅ Verification Checklist

- [ ] DBeaver installed and configured
- [ ] Database connection successful
- [ ] Database created
- [ ] Schema imported (11 tables)
- [ ] Sample data imported (optional)
- [ ] Can view and query data
- [ ] Application .env configured
- [ ] Sequelize installed
- [ ] Application connects to database

---

## 🎯 Next Steps

1. ✅ Complete database setup in DBeaver
2. ✅ Import schema and sample data
3. ✅ Configure application
4. ✅ Test database connection
5. ✅ Start application
6. ✅ Login and test features

---

## 📞 Support Resources

- **DBeaver Documentation:** https://dbeaver.io/docs/
- **MySQL Documentation:** https://dev.mysql.com/doc/
- **PostgreSQL Documentation:** https://www.postgresql.org/docs/
- **Sequelize Documentation:** https://sequelize.org/docs/

---

**Version:** 2.0.0  
**Last Updated:** 2024  
**Database:** SQL (MySQL/PostgreSQL/SQL Server)
