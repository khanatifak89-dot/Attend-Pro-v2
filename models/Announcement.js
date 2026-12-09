const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');

class Announcement extends Model {}

Announcement.init({
    ANNOUNCEMENT_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    TITLE: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    CONTENT: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    
    // Author
    CREATED_BY: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    
    // Target audience
    TARGET_AUDIENCE: {
        type: DataTypes.ENUM('all', 'students', 'teachers', 'specific-class', 'specific-branch'),
        defaultValue: 'all'
    },
    TARGET_CLASSES: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    TARGET_BRANCHES: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    
    // Priority
    PRIORITY: {
        type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
        defaultValue: 'medium'
    },
    
    // Attachments
    ATTACHMENTS: {
        type: DataTypes.JSON,
        defaultValue: []
    },
    
    // Status
    IS_ACTIVE: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    PUBLISHED_AT: {
        type: DataTypes.DATE,
        allowNull: true
    },
    EXPIRES_AT: {
        type: DataTypes.DATE,
        allowNull: true
    },
    
    // Read tracking
    READ_BY: {
        type: DataTypes.JSON,
        defaultValue: []
    }
}, {
    sequelize,
    modelName: 'Announcement',
    tableName: 'announcements',
    timestamps: true,
    indexes: [
        { fields: ['IS_ACTIVE', 'PUBLISHED_AT'] },
        { fields: ['TARGET_AUDIENCE', 'IS_ACTIVE'] },
        { fields: ['CREATED_BY'] }
    ]
});

module.exports = Announcement;
