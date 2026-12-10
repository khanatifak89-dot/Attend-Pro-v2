/**
 * ScanLog Model - QR Scan Audit Trail
 * Lightweight logging without storing sensitive data
 */

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ScanLog = sequelize.define('ScanLog', {
    LOG_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    SESSION_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'attendance_sessions',
            key: 'SESSION_ID'
        }
    },
    USER_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    SUCCESS: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    REASON: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Failure reason: invalid_token, not_enrolled, already_marked, etc.'
    },
    IP_ADDRESS: {
        type: DataTypes.STRING(45),
        allowNull: true,
        comment: 'IPv4 or IPv6 address'
    },
    CREATED_AT: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'scan_logs',
    timestamps: false,
    indexes: [
        { fields: ['SESSION_ID'] },
        { fields: ['USER_ID'] },
        { fields: ['CREATED_AT'] }
    ]
});

module.exports = ScanLog;
