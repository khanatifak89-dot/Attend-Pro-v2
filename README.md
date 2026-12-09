# AttendPro Enhanced - Attendance Management System

A comprehensive attendance management system with QR code scanning, analytics, reports, and smart features.

## 🚀 Quick Start

### Option 1: Demo Mode (No Database Required)
Test the application immediately without database setup:

```bash
cd new-version
npm install
npm run demo
```

Visit `http://localhost:3000` and login with:
- **Admin**: admin / admin123
- **Teacher**: teacher1 / teacher123
- **Student**: student1 / student123

### Option 2: Production Mode (With Database)

1. **Install Dependencies**
```bash
npm install
```

2. **Setup Database**
   - See [INSTALL.md](./INSTALL.md) for detailed installation steps
   - See [DBEAVER_SETUP_GUIDE.md](./DBEAVER_SETUP_GUIDE.md) for database setup

3. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. **Start Application**
```bash
npm start
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [INSTALL.md](./INSTALL.md) | Complete installation guide |
| [DBEAVER_SETUP_GUIDE.md](./DBEAVER_SETUP_GUIDE.md) | Database setup with DBeaver |
| [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md) | Environment configuration reference |
| [SQL_DATABASE_SUMMARY.md](./SQL_DATABASE_SUMMARY.md) | Database schema overview |

---

## ✨ Features

### Core Features
- 🔐 User authentication with role-based access (Admin, Teacher, Student, HOD, Principal)
- 📱 QR code-based attendance marking
- 📊 Real-time analytics and dashboards
- 📈 Attendance reports and defaulter tracking
- 📢 Announcements system
- 📝 Leave request management
- 🔔 Notification system
- 📄 PDF and Excel export
- 🔍 Advanced search and filtering
- 📧 Email notifications (infrastructure ready)
- 🔒 Security features (rate limiting, session management)

### User Roles
- **Admin/Principal**: Full system access
- **HOD**: Department-level management
- **Teacher**: Class and attendance management
- **Student**: View attendance and submit leave requests

---

## 🛠️ Technology Stack

### Backend
- Node.js + Express.js
- Sequelize ORM
- MySQL / PostgreSQL / MariaDB / MSSQL
- Session management with SQL store

### Frontend
- EJS templates
- Vanilla JavaScript
- CSS3
- Chart.js for analytics

### Features
- QR Code generation
- PDF generation (PDFKit)
- Excel export (ExcelJS)
- Email service (Nodemailer)
- Logging (Winston)
- Security (Helmet, Rate limiting)

---

## 📦 Project Structure

```
new-version/
├── config/           # Database and session configuration
├── database/         # SQL schema and sample data
├── middleware/       # Authentication, validation, security
├── models/           # Sequelize models (8 models)
├── routes/           # Express routes (10 route files)
├── views/            # EJS templates
├── public/           # Static files (CSS, JS)
├── utils/            # Utilities (logger, email, PDF, Excel)
├── server.js         # Main server file
├── demo-server.js    # Demo mode server
└── package.json      # Dependencies
```

---

## 🔧 Configuration

### Minimum Required Settings (.env)

```env
# Database
DB_TYPE=mysql          # or postgres, mssql, mariadb
DB_HOST=localhost
DB_PORT=3306          # or 5432 for postgres
DB_NAME=attendpro
DB_USER=root
DB_PASSWORD=your_password

# Session
SESSION_SECRET=your-secret-key-change-in-production

# Server
PORT=3000
BASE_URL=http://localhost:3000
```

See [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md) for all configuration options.

---

## 🗄️ Database Support

The application supports multiple SQL databases:
- ✅ MySQL 5.7+
- ✅ PostgreSQL 12+
- ✅ MariaDB 10.3+
- ✅ Microsoft SQL Server 2017+

Just change `DB_TYPE` in `.env` file.

---

## 🧪 Testing

### Demo Mode
```bash
npm run demo
```

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

---

## 🔒 Security Features

- Password hashing with bcrypt
- Session management with SQL store
- Rate limiting on authentication endpoints
- Input sanitization
- Security headers (Helmet)
- Account lockout after failed attempts
- Role-based access control
- Audit logging

---

## 📊 Database Schema

The system uses 11 tables:
- users
- classes
- students
- attendance
- leave_requests
- notifications
- announcements
- audit_logs
- sessions (auto-created)

See [SQL_DATABASE_SUMMARY.md](./SQL_DATABASE_SUMMARY.md) for complete schema details.

---

## 🚀 Deployment

### Prerequisites
- Node.js 14+
- MySQL 5.7+ or PostgreSQL 12+
- DBeaver or similar SQL client (for setup)

### Deployment Steps
1. Setup database server
2. Run SQL schema (`database/schema.sql`)
3. Configure environment variables (`.env`)
4. Install dependencies (`npm install`)
5. Start server (`npm start`)

### Production Considerations
- Set `NODE_ENV=production`
- Use strong `SESSION_SECRET`
- Enable HTTPS
- Setup database backups
- Configure proper logging
- Use process manager (PM2, systemd)

---

## 📝 API Endpoints

### Authentication
- `GET /` - Landing page
- `GET /login` - Login page
- `POST /login` - Login user
- `GET /register` - Registration page
- `POST /register` - Register user
- `GET /logout` - Logout user

### Dashboard
- `GET /dashboard` - Main dashboard

### Classes
- `GET /class` - List classes
- `GET /class/create` - Create class form
- `POST /class/create` - Create class
- `GET /class/:id` - View class details
- `DELETE /class/:id` - Delete class

### Students
- `GET /student/portal` - Student portal
- `POST /student/add/:classId` - Add student
- `DELETE /student/:studentId` - Delete student

### Attendance
- `GET /attendance/qr/:classId` - Generate QR code
- `GET /attendance/mark/:classId` - Mark attendance page
- `POST /attendance/mark/:classId` - Mark attendance
- `POST /attendance/bulk/:classId` - Bulk mark attendance

### Reports
- `GET /reports` - Reports dashboard
- `GET /reports/defaulters` - Defaulters list
- `GET /reports/class/:id` - Class report

### Leave Requests
- `POST /leave/apply` - Apply for leave
- `GET /leave/requests/:classId` - View leave requests
- `POST /leave/review/:leaveId` - Approve/reject leave

### Notifications
- `GET /notifications` - List notifications
- `POST /notifications/:id/read` - Mark as read
- `POST /notifications/mark-all-read` - Mark all as read

### Announcements
- `GET /announcements` - List announcements
- `GET /announcements/create` - Create announcement form
- `POST /announcements/create` - Create announcement
- `GET /announcements/:id` - View announcement

---

## 🆘 Troubleshooting

### Database Connection Failed
- Check `.env` configuration
- Ensure database server is running
- Verify credentials and database exists

### Routes Returning Errors
- Check server logs for details
- Verify database tables exist
- Ensure sample data is loaded (if needed)

### Session Issues
- Clear browser cookies
- Check `SESSION_SECRET` is set
- Verify sessions table exists

---

## 📄 License

MIT License

---

## 🎯 Version

**Version**: 2.0.0  
**Status**: Production Ready  
**Database**: SQL (MySQL, PostgreSQL, MariaDB, MSSQL)

---

## 📞 Support

For installation help, see:
- [INSTALL.md](./INSTALL.md) - Installation guide
- [DBEAVER_SETUP_GUIDE.md](./DBEAVER_SETUP_GUIDE.md) - Database setup
- [ENV_CONFIGURATION.md](./ENV_CONFIGURATION.md) - Configuration guide

---

**Ready to use!** Start with demo mode or follow the installation guide.
