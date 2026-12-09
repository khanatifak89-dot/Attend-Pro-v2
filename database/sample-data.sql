-- AttendPro Enhanced - Sample Data
-- Run this after schema.sql to populate with test data
-- Use in DBeaver for testing

-- ============================================
-- SAMPLE USERS
-- ============================================

-- Teachers (password: teacher123)
INSERT INTO users (username, password, full_name, email, role, department, phone, is_active) VALUES
('prof.smith', '$2b$10$rKvVPZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. John Smith', 'john.smith@attendpro.com', 'teacher', 'Computer Science', '9876543210', TRUE),
('prof.johnson', '$2b$10$rKvVPZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. Sarah Johnson', 'sarah.johnson@attendpro.com', 'teacher', 'Computer Science', '9876543211', TRUE),
('prof.williams', '$2b$10$rKvVPZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. Michael Williams', 'michael.williams@attendpro.com', 'teacher', 'Electronics', '9876543212', TRUE),
('prof.brown', '$2b$10$rKvVPZqGvVZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. Emily Brown', 'emily.brown@attendpro.com', 'teacher', 'Mechanical', '9876543213', TRUE),
('prof.davis', '$2b$10$rKvVPZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. Robert Davis', 'robert.davis@attendpro.com', 'teacher', 'Civil', '9876543214', TRUE);

-- HOD (password: hod123)
INSERT INTO users (username, password, full_name, email, role, department, phone, is_active) VALUES
('hod.cs', '$2b$10$rKvVPZqGvVZqGvVZqGvVZuK5YqGvVZqGvVZqGvVZqGvVZqGvVZqGv', 'Dr. James Anderson', 'james.anderson@attendpro.com', 'hod', 'Computer Science', '9876543215', TRUE);

-- ============================================
-- SAMPLE CLASSES
-- ============================================

INSERT INTO classes (class_name, subject, branch, semester, year, room_number, created_by, schedule_days, schedule_start_time, schedule_end_time, is_active) VALUES
('CS101', 'Introduction to Programming', 'Computer Science', 1, 2024, 'Lab 101', 1, '["Monday","Wednesday","Friday"]', '09:00:00', '10:30:00', TRUE),
('CS201', 'Data Structures', 'Computer Science', 2, 2024, 'Lab 102', 1, '["Tuesday","Thursday"]', '10:00:00', '11:30:00', TRUE),
('CS301', 'Database Management', 'Computer Science', 3, 2024, 'Lab 103', 1, '["Monday","Wednesday"]', '11:00:00', '12:30:00', TRUE),
('CS401', 'Web Development', 'Computer Science', 4, 2024, 'Lab 104', 1, '["Tuesday","Friday"]', '14:00:00', '15:30:00', TRUE),
('EC101', 'Digital Electronics', 'Electronics', 1, 2024, 'Room 201', 1, '["Monday","Thursday"]', '09:00:00', '10:30:00', TRUE),
('ME101', 'Engineering Mechanics', 'Mechanical', 1, 2024, 'Room 301', 1, '["Wednesday","Friday"]', '10:00:00', '11:30:00', TRUE),
('CE101', 'Surveying', 'Civil', 1, 2024, 'Room 401', 1, '["Tuesday","Thursday"]', '11:00:00', '12:30:00', TRUE);

-- ============================================
-- ASSIGN TEACHERS TO CLASSES
-- ============================================

INSERT INTO class_teachers (class_id, teacher_id) VALUES
(1, 2), -- CS101 -> Prof. Smith
(2, 2), -- CS201 -> Prof. Smith
(3, 3), -- CS301 -> Prof. Johnson
(4, 3), -- CS401 -> Prof. Johnson
(5, 4), -- EC101 -> Prof. Williams
(6, 5), -- ME101 -> Prof. Brown
(7, 6); -- CE101 -> Prof. Davis

-- ============================================
-- SAMPLE STUDENTS
-- ============================================

-- CS101 Students
INSERT INTO students (class_id, roll_number, full_name, email, phone, branch, semester, year) VALUES
(1, 'CS2024001', 'Alice Johnson', 'alice.johnson@student.com', '9800000001', 'Computer Science', 1, 2024),
(1, 'CS2024002', 'Bob Smith', 'bob.smith@student.com', '9800000002', 'Computer Science', 1, 2024),
(1, 'CS2024003', 'Charlie Brown', 'charlie.brown@student.com', '9800000003', 'Computer Science', 1, 2024),
(1, 'CS2024004', 'Diana Prince', 'diana.prince@student.com', '9800000004', 'Computer Science', 1, 2024),
(1, 'CS2024005', 'Eve Adams', 'eve.adams@student.com', '9800000005', 'Computer Science', 1, 2024),
(1, 'CS2024006', 'Frank Miller', 'frank.miller@student.com', '9800000006', 'Computer Science', 1, 2024),
(1, 'CS2024007', 'Grace Lee', 'grace.lee@student.com', '9800000007', 'Computer Science', 1, 2024),
(1, 'CS2024008', 'Henry Wilson', 'henry.wilson@student.com', '9800000008', 'Computer Science', 1, 2024),
(1, 'CS2024009', 'Ivy Chen', 'ivy.chen@student.com', '9800000009', 'Computer Science', 1, 2024),
(1, 'CS2024010', 'Jack Davis', 'jack.davis@student.com', '9800000010', 'Computer Science', 1, 2024);

-- CS201 Students
INSERT INTO students (class_id, roll_number, full_name, email, phone, branch, semester, year) VALUES
(2, 'CS2024011', 'Kate Martinez', 'kate.martinez@student.com', '9800000011', 'Computer Science', 2, 2024),
(2, 'CS2024012', 'Liam Garcia', 'liam.garcia@student.com', '9800000012', 'Computer Science', 2, 2024),
(2, 'CS2024013', 'Mia Rodriguez', 'mia.rodriguez@student.com', '9800000013', 'Computer Science', 2, 2024),
(2, 'CS2024014', 'Noah Taylor', 'noah.taylor@student.com', '9800000014', 'Computer Science', 2, 2024),
(2, 'CS2024015', 'Olivia Anderson', 'olivia.anderson@student.com', '9800000015', 'Computer Science', 2, 2024);

-- EC101 Students
INSERT INTO students (class_id, roll_number, full_name, email, phone, branch, semester, year) VALUES
(5, 'EC2024001', 'Peter Parker', 'peter.parker@student.com', '9800000016', 'Electronics', 1, 2024),
(5, 'EC2024002', 'Quinn Roberts', 'quinn.roberts@student.com', '9800000017', 'Electronics', 1, 2024),
(5, 'EC2024003', 'Rachel Green', 'rachel.green@student.com', '9800000018', 'Electronics', 1, 2024),
(5, 'EC2024004', 'Sam Wilson', 'sam.wilson@student.com', '9800000019', 'Electronics', 1, 2024),
(5, 'EC2024005', 'Tina Turner', 'tina.turner@student.com', '9800000020', 'Electronics', 1, 2024);

-- ============================================
-- SAMPLE ATTENDANCE RECORDS (Last 7 days)
-- ============================================

-- CS101 Attendance
INSERT INTO attendance (student_id, class_id, date, status, marking_method, marked_by) VALUES
-- Day 1
(1, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'present', 'qr', 2),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'present', 'qr', 2),
(3, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'absent', 'manual', 2),
(4, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'present', 'qr', 2),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'present', 'qr', 2),
-- Day 2
(1, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'present', 'qr', 2),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'absent', 'manual', 2),
(3, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'present', 'qr', 2),
(4, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'present', 'qr', 2),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'absent', 'manual', 2),
-- Day 3
(1, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', 'qr', 2),
(2, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', 'qr', 2),
(3, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', 'qr', 2),
(4, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'absent', 'manual', 2),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'present', 'qr', 2);

-- ============================================
-- SAMPLE ANNOUNCEMENTS
-- ============================================

INSERT INTO announcements (title, content, target_audience, priority, created_by, published_at, is_active) VALUES
('Welcome to AttendPro Enhanced!', 'Welcome to the new attendance management system. Explore the features and provide feedback.', 'all', 'normal', 1, NOW(), TRUE),
('Mid-Term Examinations', 'Mid-term exams will be held from March 15-20, 2024. Please check your class schedules.', 'students', 'high', 1, NOW(), TRUE),
('Faculty Meeting', 'Faculty meeting scheduled for March 10, 2024 at 2:00 PM in the conference hall.', 'teachers', 'normal', 1, NOW(), TRUE),
('System Maintenance', 'System maintenance on March 8, 2024 from 12:00 AM to 4:00 AM.', 'all', 'urgent', 1, NOW(), TRUE);

-- ============================================
-- SAMPLE LEAVE REQUEST
-- ============================================

INSERT INTO leave_requests (student_id, class_id, start_date, end_date, reason, leave_type, status) VALUES
(1, 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Medical appointment', 'sick', 'pending'),
(3, 1, DATE_ADD(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Family function', 'personal', 'pending');

-- ============================================
-- UPDATE STATISTICS
-- ============================================

-- Update student statistics based on attendance
CALL update_student_stats(1);
CALL update_student_stats(2);
CALL update_student_stats(3);
CALL update_student_stats(4);
CALL update_student_stats(5);

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check data
SELECT 'Users' AS table_name, COUNT(*) AS count FROM users
UNION ALL
SELECT 'Classes', COUNT(*) FROM classes
UNION ALL
SELECT 'Students', COUNT(*) FROM students
UNION ALL
SELECT 'Attendance', COUNT(*) FROM attendance
UNION ALL
SELECT 'Announcements', COUNT(*) FROM announcements;

-- ============================================
-- END OF SAMPLE DATA
-- ============================================
