const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class Notification extends Model {}

Notification.init({
    NOTIFICATION_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    USER_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    
    // Notification details
    TITLE: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    MESSAGE: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    TYPE: {
        type: DataTypes.ENUM('info', 'warning', 'alert', 'success', 'announcement'),
        defaultValue: 'info'
    },
    
    // Category
    CATEGORY: {
        type: DataTypes.ENUM('attendance', 'leave', 'announcement', 'system', 'report'),
        defaultValue: 'system'
    },
    
    // Related entities
    RELATED_CLASS_ID: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'classes',
            key: 'CLASS_ID'
        }
    },
    RELATED_STUDENT_ID: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'students',
            key: 'STUDENT_ID'
        }
    },
    
    // Action link
    ACTION_URL: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    ACTION_TEXT: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    
    // Status
    IS_READ: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    READ_AT: {
        type: DataTypes.DATE,
        allowNull: true
    },
    
    // Delivery
    DELIVERY_METHOD: {
        type: DataTypes.JSON,
        defaultValue: ['in-app']
    },
    EMAIL_SENT: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    SMS_SENT: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    
    // Expiry
    EXPIRES_AT: {
        type: DataTypes.DATE,
        allowNull: true
    }
}, {
    sequelize,
    modelName: 'Notification',
    tableName: 'notifications',
    timestamps: true,
    indexes: [
        { fields: ['USER_ID', 'IS_READ', 'createdAt'] },
        { fields: ['EXPIRES_AT'] }
    ]
});

module.exports = Notification;
