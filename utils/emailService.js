const nodemailer = require('nodemailer');
const logger = require('./logger');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransporter({
            host: process.env.EMAIL_HOST,
            port: process.env.EMAIL_PORT,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });
    }
    
    // Send Low Attendance Alert
    async sendLowAttendanceAlert(student, classData, stats) {
        try {
            if (!process.env.ENABLE_EMAIL_NOTIFICATIONS) return;
            
            const mailOptions = {
                from: `"AttendPro" <${process.env.EMAIL_USER}>`,
                to: student.EMAIL,
                subject: `⚠️ Low Attendance Alert - ${classData.CLASSNAME}`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">AttendPro</h1>
                        </div>
                        <div style="padding: 30px; background: #f8f9fa;">
                            <h2 style="color: #dc3545;">⚠️ Low Attendance Alert</h2>
                            <p>Dear ${student.NAME},</p>
                            <p>Your attendance in <strong>${classData.CLASSNAME}</strong> has fallen below the minimum requirement.</p>
                            
                            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                <h3>Attendance Summary</h3>
                                <p><strong>Current Attendance:</strong> ${Math.round(stats.attendancePercentage)}%</p>
                                <p><strong>Classes Attended:</strong> ${stats.classesAttended} / ${stats.totalClasses}</p>
                                <p><strong>Required:</strong> ${process.env.MINIMUM_ATTENDANCE_PERCENTAGE || 75}%</p>
                            </div>
                            
                            <p>Please ensure regular attendance to meet the minimum requirement.</p>
                            
                            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6;">
                                <p style="color: #666; font-size: 12px;">
                                    This is an automated message from AttendPro. Please do not reply to this email.
                                </p>
                            </div>
                        </div>
                    </div>
                `
            };
            
            await this.transporter.sendMail(mailOptions);
            logger.info('Low attendance email sent:', { studentId: student._id, email: student.EMAIL });
            
        } catch (error) {
            logger.error('Failed to send low attendance email:', error);
        }
    }
    
    // Send Weekly Attendance Summary
    async sendWeeklySummary(student, classStats) {
        try {
            if (!process.env.ENABLE_EMAIL_NOTIFICATIONS) return;
            
            const statsHtml = classStats.map(stat => `
                <tr>
                    <td style="padding: 10px; border: 1px solid #dee2e6;">${stat.class.CLASSNAME}</td>
                    <td style="padding: 10px; border: 1px solid #dee2e6;">${stat.stats.classesAttended}</td>
                    <td style="padding: 10px; border: 1px solid #dee2e6;">${stat.stats.totalClasses}</td>
                    <td style="padding: 10px; border: 1px solid #dee2e6; color: ${stat.stats.attendancePercentage >= 75 ? '#28a745' : '#dc3545'};">
                        ${Math.round(stat.stats.attendancePercentage)}%
                    </td>
                </tr>
            `).join('');
            
            const mailOptions = {
                from: `"AttendPro" <${process.env.EMAIL_USER}>`,
                to: student.EMAIL,
                subject: '📊 Weekly Attendance Summary',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">AttendPro</h1>
                        </div>
                        <div style="padding: 30px; background: #f8f9fa;">
                            <h2>📊 Your Weekly Attendance Summary</h2>
                            <p>Dear ${student.NAME},</p>
                            <p>Here's your attendance summary for this week:</p>
                            
                            <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background: white;">
                                <thead>
                                    <tr style="background: #667eea; color: white;">
                                        <th style="padding: 10px; text-align: left;">Class</th>
                                        <th style="padding: 10px; text-align: left;">Present</th>
                                        <th style="padding: 10px; text-align: left;">Total</th>
                                        <th style="padding: 10px; text-align: left;">Percentage</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${statsHtml}
                                </tbody>
                            </table>
                            
                            <p>Keep up the good work!</p>
                        </div>
                    </div>
                `
            };
            
            await this.transporter.sendMail(mailOptions);
            logger.info('Weekly summary email sent:', { studentId: student._id });
            
        } catch (error) {
            logger.error('Failed to send weekly summary:', error);
        }
    }
    
    // Send Leave Request Notification
    async sendLeaveNotification(teacher, student, leaveRequest, status) {
        try {
            if (!process.env.ENABLE_EMAIL_NOTIFICATIONS) return;
            
            const mailOptions = {
                from: `"AttendPro" <${process.env.EMAIL_USER}>`,
                to: teacher.EMAIL,
                subject: `Leave Request ${status === 'pending' ? 'Submitted' : status.toUpperCase()}`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">AttendPro</h1>
                        </div>
                        <div style="padding: 30px; background: #f8f9fa;">
                            <h2>Leave Request ${status.toUpperCase()}</h2>
                            <p>Dear ${teacher.FULLNAME},</p>
                            <p>${student.NAME} has ${status === 'pending' ? 'submitted' : status} a leave request.</p>
                            
                            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                <p><strong>Student:</strong> ${student.NAME} (${student.ROLLNO})</p>
                                <p><strong>Period:</strong> ${new Date(leaveRequest.startDate).toLocaleDateString()} - ${new Date(leaveRequest.endDate).toLocaleDateString()}</p>
                                <p><strong>Reason:</strong> ${leaveRequest.reason}</p>
                                <p><strong>Type:</strong> ${leaveRequest.leaveType}</p>
                            </div>
                            
                            ${status === 'pending' ? '<p>Please review and take action on this request.</p>' : ''}
                        </div>
                    </div>
                `
            };
            
            await this.transporter.sendMail(mailOptions);
            logger.info('Leave notification email sent:', { teacherId: teacher._id });
            
        } catch (error) {
            logger.error('Failed to send leave notification:', error);
        }
    }
    
    // Send Announcement Email
    async sendAnnouncementEmail(users, announcement) {
        try {
            if (!process.env.ENABLE_EMAIL_NOTIFICATIONS) return;
            
            const recipients = users.map(u => u.EMAIL).filter(Boolean);
            
            if (recipients.length === 0) return;
            
            const mailOptions = {
                from: `"AttendPro" <${process.env.EMAIL_USER}>`,
                bcc: recipients,
                subject: `📢 ${announcement.title}`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 30px; text-align: center;">
                            <h1 style="color: white; margin: 0;">AttendPro</h1>
                        </div>
                        <div style="padding: 30px; background: #f8f9fa;">
                            <h2>📢 ${announcement.title}</h2>
                            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0;">
                                ${announcement.content}
                            </div>
                            <p style="color: #666; font-size: 12px;">
                                Posted by ${announcement.createdBy.FULLNAME} on ${new Date(announcement.publishedAt).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                `
            };
            
            await this.transporter.sendMail(mailOptions);
            logger.info('Announcement email sent:', { announcementId: announcement._id, recipients: recipients.length });
            
        } catch (error) {
            logger.error('Failed to send announcement email:', error);
        }
    }
}

module.exports = new EmailService();
