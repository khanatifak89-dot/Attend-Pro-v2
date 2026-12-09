const User = require('./User');
const Class = require('./Class');
const Student = require('./Student');
const Attendance = require('./Attendance');
const AttendanceSession = require('./AttendanceSession');
const LeaveRequest = require('./LeaveRequest');
const Notification = require('./Notification');
const Announcement = require('./Announcement');
const AuditLog = require('./AuditLog');

// Define associations

// User associations
User.hasMany(Class, { foreignKey: 'CREATEDBY', as: 'createdClasses' });
User.hasMany(Notification, { foreignKey: 'USER_ID', as: 'notifications' });
User.hasMany(Announcement, { foreignKey: 'CREATED_BY', as: 'announcements' });
User.hasMany(AuditLog, { foreignKey: 'USER_ID', as: 'auditLogs' });
User.hasOne(Student, { foreignKey: 'USER_ID', as: 'studentProfile' });

// Class associations
Class.belongsTo(User, { foreignKey: 'CREATEDBY', as: 'creator' });
Class.hasMany(Student, { foreignKey: 'CLASS_ID', as: 'students' });
Class.hasMany(Attendance, { foreignKey: 'CLASS_ID', as: 'attendanceRecords' });
Class.hasMany(LeaveRequest, { foreignKey: 'CLASS_ID', as: 'leaveRequests' });

// Student associations
Student.belongsTo(Class, { foreignKey: 'CLASS_ID', as: 'class' });
Student.belongsTo(User, { foreignKey: 'USER_ID', as: 'user' });
Student.hasMany(Attendance, { foreignKey: 'STUDENT_ID', as: 'attendanceRecords' });
Student.hasMany(LeaveRequest, { foreignKey: 'STUDENT_ID', as: 'leaveRequests' });

// Attendance associations
Attendance.belongsTo(Student, { foreignKey: 'STUDENT_ID', as: 'student' });
Attendance.belongsTo(Class, { foreignKey: 'CLASS_ID', as: 'class' });
Attendance.belongsTo(User, { foreignKey: 'MARKED_BY', as: 'markedBy' });
Attendance.belongsTo(LeaveRequest, { foreignKey: 'LEAVE_REQUEST_ID', as: 'leaveRequest' });

// AttendanceSession associations
AttendanceSession.belongsTo(Class, { foreignKey: 'CLASS_ID', as: 'class' });
AttendanceSession.belongsTo(User, { foreignKey: 'STARTED_BY', as: 'startedBy' });
Class.hasMany(AttendanceSession, { foreignKey: 'CLASS_ID', as: 'attendanceSessions' });

// LeaveRequest associations
LeaveRequest.belongsTo(Student, { foreignKey: 'STUDENT_ID', as: 'student' });
LeaveRequest.belongsTo(Class, { foreignKey: 'CLASS_ID', as: 'class' });
LeaveRequest.belongsTo(User, { foreignKey: 'REVIEWED_BY', as: 'reviewer' });

// Notification associations
Notification.belongsTo(User, { foreignKey: 'USER_ID', as: 'user' });
Notification.belongsTo(Class, { foreignKey: 'RELATED_CLASS_ID', as: 'relatedClass' });
Notification.belongsTo(Student, { foreignKey: 'RELATED_STUDENT_ID', as: 'relatedStudent' });

// Announcement associations
Announcement.belongsTo(User, { foreignKey: 'CREATED_BY', as: 'creator' });

// AuditLog associations
AuditLog.belongsTo(User, { foreignKey: 'USER_ID', as: 'user' });

module.exports = {
    User,
    Class,
    Student,
    Attendance,
    AttendanceSession,
    LeaveRequest,
    Notification,
    Announcement,
    AuditLog
};
