const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class Attendance extends Model {
    // Modify attendance with audit trail
    async modifyStatus(newStatus, modifiedBy, reason) {
        const history = this.MODIFICATION_HISTORY || [];
        history.push({
            modifiedBy,
            modifiedAt: new Date(),
            previousStatus: this.STATUS,
            newStatus,
            reason
        });
        
        this.MODIFICATION_HISTORY = history;
        this.STATUS = newStatus;
        this.IS_MODIFIED = true;
        
        await this.save();
    }
}

Attendance.init({
    ATTENDANCE_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    STUDENT_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'students',
            key: 'STUDENT_ID'
        }
    },
    CLASS_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'classes',
            key: 'CLASS_ID'
        }
    },
    DATE: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    STATUS: {
        type: DataTypes.ENUM('present', 'absent', 'late', 'excused', 'on-leave'),
        defaultValue: 'absent'
    },
    LECTURES: {
        type: DataTypes.INTEGER,
        defaultValue: 1
    },
    
    // Marking details
    MARKED_BY: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    MARKED_AT: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    MARKING_METHOD: {
        type: DataTypes.ENUM('qr', 'manual', 'biometric', 'bulk', 'auto'),
        defaultValue: 'manual'
    },
    
    // Geolocation
    LOCATION: {
        type: DataTypes.JSON,
        defaultValue: null
    },
    
    // Device info
    DEVICE_INFO: {
        type: DataTypes.JSON,
        defaultValue: null
    },
    
    // Leave/Excuse details
    LEAVE_REQUEST_ID: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'leave_requests',
            key: 'LEAVE_ID'
        }
    },
    EXCUSE_REASON: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    EXCUSE_DOCUMENT: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    
    // Modification tracking
    IS_MODIFIED: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    MODIFICATION_HISTORY: {
        type: DataTypes.JSON,
        defaultValue: []
    }
}, {
    sequelize,
    modelName: 'Attendance',
    tableName: 'attendance',
    timestamps: true,
    indexes: [
        { fields: ['STUDENT_ID', 'CLASS_ID', 'DATE'], unique: true },
        { fields: ['CLASS_ID', 'DATE'] },
        { fields: ['STUDENT_ID', 'DATE'] },
        { fields: ['STATUS'] }
    ]
});

module.exports = Attendance;
