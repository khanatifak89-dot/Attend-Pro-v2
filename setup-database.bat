@echo off
echo ========================================
echo AttendPro Database Setup
echo ========================================
echo.

set MYSQL_PATH="C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

echo Step 1: Creating database...
%MYSQL_PATH% -u root -p -e "CREATE DATABASE IF NOT EXISTS attendpro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if %errorlevel% neq 0 (
    echo ERROR: Failed to create database
    pause
    exit /b 1
)
echo Database created successfully!
echo.

echo Step 2: Loading schema...
%MYSQL_PATH% -u root -p attendpro < database\schema.sql
if %errorlevel% neq 0 (
    echo ERROR: Failed to load schema
    pause
    exit /b 1
)
echo Schema loaded successfully!
echo.

echo Step 3: Loading sample data...
%MYSQL_PATH% -u root -p attendpro < database\sample-data.sql
if %errorlevel% neq 0 (
    echo ERROR: Failed to load sample data
    pause
    exit /b 1
)
echo Sample data loaded successfully!
echo.

echo ========================================
echo Database setup complete!
echo ========================================
echo.
echo Next steps:
echo 1. Copy .env.example to .env
echo 2. Update .env with your database password
echo 3. Run: npm install
echo 4. Run: npm start
echo.
pause
