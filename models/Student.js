const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class Student extends Model {
    // Update attendance statistics
    async updateAttendanceStats() {
        const Attendance = require('./Attendance');
        
        const totalClasses = await Attendance.count({ 
            where: {
                STUDENT_ID: this.STUDENT_ID,
                CLASS_ID: this.CLASS_ID
            }
        });
        
        const classesAttended = await Attendance.count({ 
            where: {
                STUDENT_ID: this.STUDENT_ID,
                CLASS_ID: this.CLASS_ID,
                STATUS: 'present'
            }
        });
        
        const percentage = totalClasses > 0 ? (classesAttended / totalClasses) * 100 : 0;
        
        this.STATS = {
            totalClasses,
            classesAttended,
            attendancePercentage: Math.round(percentage * 100) / 100,
            lastUpdated: new Date()
        };
        
        await this.save();
        return this.STATS;
    }
    
    // Check if student is at risk (below threshold)
    isAtRisk(threshold = 75) {
        return this.STATS?.attendancePercentage < threshold;
    }
}

Student.init({
    STUDENT_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    NAME: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    ROLLNO: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    EMAIL: {
        type: DataTypes.STRING(100),
        allowNull: true,
        validate: {
            isEmail: true
        }
    },
    PHONE: {
        type: DataTypes.STRING(15),
        allowNull: true
    },
    
    // Class association
    CLASS_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'classes',
            key: 'CLASS_ID'
        }
    },
    
    // User account (if registered)
    USER_ID: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    
    // Additional info
    BRANCH: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    YEAR: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    SEMESTER: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    
    // Parent/Guardian info
    PARENT_NAME: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    PARENT_EMAIL: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    PARENT_PHONE: {
        type: DataTypes.STRING(15),
        allowNull: true
    },
    
    // Status
    ISACTIVE: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'ISACTIVE'  // Explicit column name
    },
    
    // Attendance statistics
    STATS: {
        type: DataTypes.JSON,
        defaultValue: {
            totalClasses: 0,
            classesAttended: 0,
            attendancePercentage: 0,
            lastAttendance: null,
            consecutiveAbsences: 0,
            lastUpdated: null
        }
    }
}, {
    sequelize,
    modelName: 'Student',
    tableName: 'students',
    timestamps: true,
    indexes: [
        { fields: ['CLASS_ID', 'ROLLNO'], unique: true },
        { fields: ['CLASS_ID'] },
        { fields: ['USER_ID'] }
    ]
});

module.exports = Student;
