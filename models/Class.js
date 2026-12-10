const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

// Generate class code
function generateClassCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

class Class extends Model {
    // Calculate class duration in hours
    getClassDuration() {
        if (!this.CLASSTIME) return 1;
        
        const timeParts = this.CLASSTIME.split(' - ');
        if (timeParts.length !== 2) return 1;
        
        const [startHour, startMin] = timeParts[0].split(':').map(Number);
        const [endHour, endMin] = timeParts[1].split(':').map(Number);
        
        const durationMinutes = (endHour * 60 + endMin) - (startHour * 60 + startMin);
        return Math.ceil(durationMinutes / 60);
    }
    
    // Check if class is currently active
    isCurrentlyActive() {
        if (!this.CLASSTIME) return false;
        
        const now = new Date();
        const currentTime = now.getHours() * 60 + now.getMinutes();
        
        const timeParts = this.CLASSTIME.split(' - ');
        if (timeParts.length !== 2) return false;
        
        const [startHour, startMin] = timeParts[0].split(':').map(Number);
        const [endHour, endMin] = timeParts[1].split(':').map(Number);
        
        const classStartTime = startHour * 60 + startMin;
        const classEndTime = endHour * 60 + endMin;
        
        return currentTime >= classStartTime && currentTime <= classEndTime;
    }
}

Class.init({
    CLASS_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    CLASSNAME: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    CLASSCODE: {
        type: DataTypes.STRING(10),
        unique: true,
        allowNull: false
    },
    SUBJECT: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    BRANCH: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    YEAR: {
        type: DataTypes.STRING(10),
        allowNull: false
    },
    SEMESTER: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    
    // Schedule
    CLASSTIME: {
        type: DataTypes.STRING(20),
        allowNull: false
    },
    DAYS: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    ROOMNO: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    
    // Details
    DESCRIPTION: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    SYLLABUS: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    
    // Teachers
    CREATEDBY: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    TEACHERS: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    
    // Settings
    ISACTIVE: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'ISACTIVE'  // Explicit column name
    },
    ALLOW_LATE_ATTENDANCE: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    LATE_ATTENDANCE_MINUTES: {
        type: DataTypes.INTEGER,
        defaultValue: 15
    },
    
    // Geolocation
    GEOLOCATION_ENABLED: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    LOCATION: {
        type: DataTypes.JSON,
        defaultValue: null
    },
    
    // Statistics
    STATS: {
        type: DataTypes.JSON,
        defaultValue: {
            totalStudents: 0,
            totalClasses: 0,
            averageAttendance: 0,
            lastUpdated: null
        }
    }
}, {
    sequelize,
    modelName: 'Class',
    tableName: 'classes',
    timestamps: true,
    indexes: [
        { fields: ['CLASSCODE'], unique: true },
        { fields: ['CREATEDBY'] },
        { fields: ['BRANCH', 'YEAR'] }
    ],
    hooks: {
        beforeCreate: (classInstance) => {
            if (!classInstance.CLASSCODE) {
                classInstance.CLASSCODE = generateClassCode();
            }
        }
    }
});

module.exports = Class;
