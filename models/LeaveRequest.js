const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class LeaveRequest extends Model {}

LeaveRequest.init({
    LEAVE_ID: {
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
    
    // Leave details
    START_DATE: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    END_DATE: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    REASON: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    LEAVE_TYPE: {
        type: DataTypes.ENUM('medical', 'personal', 'emergency', 'other'),
        defaultValue: 'personal'
    },
    
    // Supporting documents
    DOCUMENTS: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    
    // Status
    STATUS: {
        type: DataTypes.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    },
    
    // Approval details
    REVIEWED_BY: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    REVIEWED_AT: {
        type: DataTypes.DATE,
        allowNull: true
    },
    REVIEW_COMMENTS: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    sequelize,
    modelName: 'LeaveRequest',
    tableName: 'leave_requests',
    timestamps: true,
    indexes: [
        { fields: ['STUDENT_ID', 'STATUS'] },
        { fields: ['CLASS_ID', 'STATUS'] },
        { fields: ['START_DATE', 'END_DATE'] }
    ]
});

module.exports = LeaveRequest;
