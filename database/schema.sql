-- AttendPro Enhanced - SQL Database Schema
-- Compatible with MySQL, PostgreSQL, and SQL Server
-- Use this script in DBeaver to create the database

-- ============================================
-- DATABASE CREATION
-- ============================================

-- For MySQL:
-- CREATE DATABASE IF NOT EXISTS attendpro_enhanced CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE attendpro_enhanced;

-- For PostgreSQL:
-- CREATE DATABASE attendpro_enhanced WITH ENCODING 'UTF8';
-- \c attendpro_enhanced;

-- ============================================
-- TABLE: users
-- ============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE,
    role ENUM('admin', 'principal', 'hod', 'teacher', 'student') NOT NULL DEFAULT 'student',
    department VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT TRUE,
    failed_login_attempts INT DEFAULT 0,
    locked_until DATETIME NULL,
    last_login DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_is_active (is_active)
);

-- ============================================
-- TABLE: classes
-- ============================================
CREATE TABLE classes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_name VARCHAR(100) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    branch VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    year INT NOT NULL,
    room_number VARCHAR(50),
    created_by INT NOT NULL,
    schedule_days VARCHAR(255), -- JSON: ["Monday", "Wednesday"]
    schedule_start_time TIME,
    schedule_end_time TIME,
    student_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_class_name (class_name),
    INDEX idx_branch (branch),
    INDEX idx_created_by (created_by),
    INDEX idx_is_active (is_active)
);

-- ============================================
-- TABLE: class_teachers (Many-to-Many)
-- ============================================
CREATE TABLE class_teachers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    teacher_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_class_teacher (class_id, teacher_id),
    INDEX idx_class_id (class_id),
    INDEX idx_teacher_id (teacher_id)
);

-- ============================================
-- TABLE: students
-- ============================================
CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    user_id INT NULL,
    roll_number VARCHAR(50) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    branch VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    year INT NOT NULL,
    address TEXT,
    parent_name VARCHAR(100),
    parent_phone VARCHAR(20),
    total_classes INT DEFAULT 0,
    total_present INT DEFAULT 0,
    total_absent INT DEFAULT 0,
    attendance_percentage DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE KEY unique_class_roll (class_id, roll_number),
    INDEX idx_class_id (class_id),
    INDEX idx_user_id (user_id),
    INDEX idx_roll_number (roll_number),
    INDEX idx_attendance_percentage (attendance_percentage)
);

-- ============================================
-- TABLE: attendance
-- ============================================
CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    class_id INT NOT NULL,
    date DATE NOT NULL,
    status ENUM('present', 'absent', 'on-leave', 'late') NOT NULL DEFAULT 'absent',
    marking_method ENUM('qr', 'manual', 'bulk', 'auto') DEFAULT 'manual',
    marked_by INT NOT NULL,
    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    location_lat DECIMAL(10, 8) NULL,
    location_lng DECIMAL(11, 8) NULL,
    ip_address VARCHAR(45),
    device_info VARCHAR(255),
    notes TEXT,
    leave_request_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_student_date (student_id, class_id, date),
    INDEX idx_student_id (student_id),
    INDEX idx_class_id (class_id),
    INDEX idx_date (date),
    INDEX idx_status (status)
);

-- ============================================
-- TABLE: leave_requests
-- ============================================
CREATE TABLE leave_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT NOT NULL,
    class_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    leave_type ENUM('sick', 'personal', 'emergency', 'other') NOT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    review_comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_student_id (student_id),
    INDEX idx_class_id (class_id),
    INDEX idx_status (status),
    INDEX idx_dates (start_date, end_date)
);

-- ============================================
-- TABLE: notifications
-- ============================================
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'alert') DEFAULT 'info',
    category VARCHAR(50),
    action_url VARCHAR(255),
    related_class_id INT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    read_at DATETIME NULL,
    expires_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (related_class_id) REFERENCES classes(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at),
    INDEX idx_expires_at (expires_at)
);

-- ============================================
-- TABLE: announcements
-- ============================================
CREATE TABLE announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    target_audience ENUM('all', 'students', 'teachers') NOT NULL DEFAULT 'all',
    priority ENUM('normal', 'high', 'urgent') DEFAULT 'normal',
    created_by INT NOT NULL,
    published_at DATETIME NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_target_audience (target_audience),
    INDEX idx_priority (priority),
    INDEX idx_is_active (is_active),
    INDEX idx_published_at (published_at)
);

-- ============================================
-- TABLE: announcement_reads (Track who read)
-- ============================================
CREATE TABLE announcement_reads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    announcement_id INT NOT NULL,
    user_id INT NOT NULL,
    read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_announcement_user (announcement_id, user_id),
    INDEX idx_announcement_id (announcement_id),
    INDEX idx_user_id (user_id)
);

-- ============================================
-- TABLE: audit_logs
-- ============================================
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details TEXT,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_timestamp (timestamp)
);

-- ============================================
-- TABLE: qr_codes (For attendance QR codes)
-- ============================================
CREATE TABLE qr_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    class_id INT NOT NULL,
    code VARCHAR(255) UNIQUE NOT NULL,
    generated_by INT NOT NULL,
    valid_from DATETIME NOT NULL,
    valid_until DATETIME NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_code (code),
    INDEX idx_class_id (class_id),
    INDEX idx_valid_until (valid_until),
    INDEX idx_is_active (is_active)
);

-- ============================================
-- VIEWS FOR REPORTING
-- ============================================

-- View: Student Attendance Summary
CREATE VIEW v_student_attendance_summary AS
SELECT 
    s.id AS student_id,
    s.roll_number,
    s.full_name,
    s.class_id,
    c.class_name,
    c.subject,
    s.total_classes,
    s.total_present,
    s.total_absent,
    s.attendance_percentage,
    CASE 
        WHEN s.attendance_percentage >= 75 THEN 'Good'
        WHEN s.attendance_percentage >= 50 THEN 'Below Threshold'
        ELSE 'Critical'
    END AS status
FROM students s
JOIN classes c ON s.class_id = c.id
WHERE c.is_active = TRUE;

-- View: Class Attendance Statistics
CREATE VIEW v_class_attendance_stats AS
SELECT 
    c.id AS class_id,
    c.class_name,
    c.subject,
    c.branch,
    c.student_count,
    COUNT(DISTINCT a.date) AS total_classes_held,
    AVG(s.attendance_percentage) AS avg_attendance_percentage,
    SUM(CASE WHEN s.attendance_percentage < 75 THEN 1 ELSE 0 END) AS defaulters_count
FROM classes c
LEFT JOIN students s ON c.id = s.class_id
LEFT JOIN attendance a ON c.id = a.class_id
WHERE c.is_active = TRUE
GROUP BY c.id, c.class_name, c.subject, c.branch, c.student_count;

-- View: Daily Attendance Report
CREATE VIEW v_daily_attendance AS
SELECT 
    a.date,
    c.class_name,
    c.subject,
    s.roll_number,
    s.full_name,
    a.status,
    a.marking_method,
    u.full_name AS marked_by_name,
    a.marked_at
FROM attendance a
JOIN students s ON a.student_id = s.id
JOIN classes c ON a.class_id = c.id
JOIN users u ON a.marked_by = u.id
ORDER BY a.date DESC, c.class_name, s.roll_number;

-- ============================================
-- STORED PROCEDURES
-- ============================================

-- Procedure: Update Student Statistics
DELIMITER //
CREATE PROCEDURE update_student_stats(IN p_student_id INT)
BEGIN
    UPDATE students s
    SET 
        total_classes = (
            SELECT COUNT(*) 
            FROM attendance 
            WHERE student_id = p_student_id
        ),
        total_present = (
            SELECT COUNT(*) 
            FROM attendance 
            WHERE student_id = p_student_id AND status = 'present'
        ),
        total_absent = (
            SELECT COUNT(*) 
            FROM attendance 
            WHERE student_id = p_student_id AND status = 'absent'
        ),
        attendance_percentage = (
            SELECT CASE 
                WHEN COUNT(*) > 0 
                THEN (SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*))
                ELSE 0 
            END
            FROM attendance 
            WHERE student_id = p_student_id
        )
    WHERE id = p_student_id;
END //
DELIMITER ;

-- ============================================
-- TRIGGERS
-- ============================================

-- Trigger: Update student stats after attendance insert
DELIMITER //
CREATE TRIGGER after_attendance_insert
AFTER INSERT ON attendance
FOR EACH ROW
BEGIN
    CALL update_student_stats(NEW.student_id);
END //
DELIMITER ;

-- Trigger: Update student stats after attendance update
DELIMITER //
CREATE TRIGGER after_attendance_update
AFTER UPDATE ON attendance
FOR EACH ROW
BEGIN
    CALL update_student_stats(NEW.student_id);
END //
DELIMITER ;

-- Trigger: Update class student count after student insert
DELIMITER //
CREATE TRIGGER after_student_insert
AFTER INSERT ON students
FOR EACH ROW
BEGIN
    UPDATE classes 
    SET student_count = student_count + 1 
    WHERE id = NEW.class_id;
END //
DELIMITER ;

-- Trigger: Update class student count after student delete
DELIMITER //
CREATE TRIGGER after_student_delete
AFTER DELETE ON students
FOR EACH ROW
BEGIN
    UPDATE classes 
    SET student_count = student_count - 1 
    WHERE id = OLD.class_id;
END //
DELIMITER ;

-- ============================================
-- INITIAL DATA (Admin User)
-- ============================================

-- NOTE: To create admin user, use the sync-database.js script instead:
--   node scripts/sync-database.js
-- 
-- This script will read the ADMIN_DEFAULT_PASSWORD from .env file
-- and create the admin user with proper password hashing.
--
-- Default admin username: admin
-- Password: Set via ADMIN_DEFAULT_PASSWORD in .env (default: 123456)
-- Email: admin@example.com

-- If you need to manually insert admin user, use this template:
-- INSERT INTO users (username, password, full_name, email, role, department, is_active)
-- VALUES (
--     'admin',
--     '$2b$10$<YOUR_BCRYPT_HASH_HERE>', -- Generate hash using: node -e "console.log(require('bcrypt').hashSync('your_password', 10))"
--     'System Administrator',
--     'admin@example.com',
--     'admin',
--     'Administration',
--     TRUE
-- );

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

-- Additional composite indexes for common queries
CREATE INDEX idx_attendance_student_date ON attendance(student_id, date);
CREATE INDEX idx_attendance_class_date ON attendance(class_id, date);
CREATE INDEX idx_students_class_percentage ON students(class_id, attendance_percentage);
CREATE INDEX idx_leave_student_status ON leave_requests(student_id, status);

-- ============================================
-- COMMENTS
-- ============================================

-- Add table comments (MySQL)
ALTER TABLE users COMMENT = 'User accounts for all roles';
ALTER TABLE classes COMMENT = 'Class/course information';
ALTER TABLE students COMMENT = 'Student profiles and enrollment';
ALTER TABLE attendance COMMENT = 'Daily attendance records';
ALTER TABLE leave_requests COMMENT = 'Student leave applications';
ALTER TABLE notifications COMMENT = 'In-app notifications';
ALTER TABLE announcements COMMENT = 'System-wide announcements';
ALTER TABLE audit_logs COMMENT = 'System audit trail';

-- ============================================
-- GRANTS (Optional - for specific user)
-- ============================================

-- CREATE USER 'attendpro_user'@'localhost' IDENTIFIED BY 'your_password';
-- GRANT ALL PRIVILEGES ON attendpro_enhanced.* TO 'attendpro_user'@'localhost';
-- FLUSH PRIVILEGES;

-- ============================================
-- END OF SCHEMA
-- ============================================
