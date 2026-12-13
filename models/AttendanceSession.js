/**
 * AttendanceSession.js - Rotating QR Code Sessions
 * 
 * Stores temporary sessions for QR-based attendance
 * Each session has a unique secret for token generation
 */

const { DataTypes, Model } = require('sequelize');
const { sequelize } = require('../config/database');
const crypto = require('crypto');

class AttendanceSession extends Model {
    /**
     * Check if session is still active
     * Includes heartbeat check (stale if no heartbeat for 45 seconds)
     */
    isActive() {
        if (!this.IS_ACTIVE || new Date() >= this.EXPIRES_AT) {
            return false;
        }
        
        // Check heartbeat staleness
        const lastSeen = new Date(this.LAST_SEEN_AT);
        const now = new Date();
        const secondsSinceLastSeen = (now - lastSeen) / 1000;
        
        return secondsSinceLastSeen <= 45;
    }
    
    /**
     * Generate a secure secret for this session
     */
    static generateSecret() {
        return crypto.randomBytes(32).toString('hex');
    }
    
    /**
     * Mark session as ended
     */
    async endSession() {
        this.IS_ACTIVE = false;
        this.ENDED_AT = new Date();
        await this.save();
    }
}

AttendanceSession.init({
    SESSION_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    
    // Related class
    CLASS_ID: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'classes',
            key: 'CLASS_ID'
        }
    },
    
    // Teacher who started the session
    STARTED_BY: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'USER_ID'
        }
    },
    
    // Secret for HMAC token generation (never sent to students)
    SECRET: {
        type: DataTypes.STRING(64),
        allowNull: false
    },
    
    // Session timing
    STARTED_AT: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    
    EXPIRES_AT: {
        type: DataTypes.DATE,
        allowNull: false
    },
    
    ENDED_AT: {
        type: DataTypes.DATE,
        allowNull: true
    },
    
    // Status
    IS_ACTIVE: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    
    // Configuration
    QR_ROTATION_SECONDS: {
        type: DataTypes.INTEGER,
        defaultValue: 10,
        comment: 'How often QR code rotates'
    },
    
    DRIFT_SLICES: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
        comment: 'Token validation window (±N slices)'
    },
    
    // Geofencing (optional)
    GEOFENCE_ENABLED: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    
    GEOFENCE_LAT: {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: true
    },
    
    GEOFENCE_LNG: {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: true
    },
    
    GEOFENCE_RADIUS: {
        type: DataTypes.INTEGER,
        defaultValue: 100,
        comment: 'Radius in meters'
    },
    
    // Statistics
    TOTAL_SCANS: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    
    SUCCESSFUL_SCANS: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    
    FAILED_SCANS: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    
    // Scan log (array of scan attempts)
    SCAN_LOG: {
        type: DataTypes.JSON,
        defaultValue: [],
        comment: 'Log of all scan attempts for security audit'
    },
    
    // Heartbeat tracking
    LAST_SEEN_AT: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        comment: 'Last heartbeat from teacher page'
    }
}, {
    sequelize,
    modelName: 'AttendanceSession',
    tableName: 'attendance_sessions',
    timestamps: true,
    indexes: [
        { fields: ['CLASS_ID'] },
        { fields: ['IS_ACTIVE'] },
        { fields: ['STARTED_AT'] },
        { fields: ['EXPIRES_AT'] }
    ],
    hooks: {
        // Auto-generate secret before creating session
        beforeCreate: (session) => {
            if (!session.SECRET) {
                session.SECRET = AttendanceSession.generateSecret();
            }
        }
    }
});

module.exports = AttendanceSession;
