const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class AuditLog extends Model {}

AuditLog.init({
    LOG_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    
    // User who performed the action
    USER_ID: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    USERNAME: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    
    // Action details
    ACTION: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    ENTITY: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    ENTITY_ID: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    
    // Changes
    CHANGES: {
        type: DataTypes.JSON,
        allowNull: true
    },
    PREVIOUS_VALUE: {
        type: DataTypes.JSON,
        allowNull: true
    },
    NEW_VALUE: {
        type: DataTypes.JSON,
        allowNull: true
    },
    
    // Request details
    IP_ADDRESS: {
        type: DataTypes.STRING(45),
        allowNull: true
    },
    USER_AGENT: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    METHOD: {
        type: DataTypes.STRING(10),
        allowNull: true
    },
    ENDPOINT: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    
    // Status
    STATUS: {
        type: DataTypes.ENUM('success', 'failure'),
        defaultValue: 'success'
    },
    ERROR_MESSAGE: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    
    // Timestamp
    TIMESTAMP: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    sequelize,
    modelName: 'AuditLog',
    tableName: 'audit_logs',
    timestamps: false,
    indexes: [
        { fields: ['USER_ID', 'TIMESTAMP'] },
        { fields: ['ENTITY', 'ENTITY_ID', 'TIMESTAMP'] },
        { fields: ['TIMESTAMP'] }
    ]
});

module.exports = AuditLog;
