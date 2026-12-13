const { DataTypes, Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');

class User extends Model {
    // Compare password method
    async comparePassword(candidatePassword) {
        return await bcrypt.compare(candidatePassword, this.PASSWORD);
    }
    
    // Check if account is locked
    isLocked() {
        return this.LOCKED_UNTIL && this.LOCKED_UNTIL > new Date();
    }
    
    // Increment login attempts
    async incrementLoginAttempts() {
        if (this.LOCKED_UNTIL && this.LOCKED_UNTIL < new Date()) {
            return this.update({
                LOGIN_ATTEMPTS: 1,
                LOCKED_UNTIL: null
            });
        }
        
        const maxAttempts = 5;
        const lockTime = 2 * 60 * 60 * 1000; // 2 hours
        
        const updates = { LOGIN_ATTEMPTS: this.LOGIN_ATTEMPTS + 1 };
        
        if (this.LOGIN_ATTEMPTS + 1 >= maxAttempts && !this.isLocked()) {
            updates.LOCKED_UNTIL = new Date(Date.now() + lockTime);
        }
        
        return this.update(updates);
    }
    
    // Reset login attempts
    async resetLoginAttempts() {
        return this.update({
            LOGIN_ATTEMPTS: 0,
            LOCKED_UNTIL: null
        });
    }
}

User.init({
    USER_ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    USERNAME: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
    },
    EMAIL: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: {
            isEmail: true
        }
    },
    PASSWORD: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    FULLNAME: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    ROLE: {
        type: DataTypes.ENUM('admin', 'teacher', 'student', 'hod', 'principal'),
        defaultValue: 'teacher'
    },
    
    // Student-specific fields
    ROLLNO: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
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
    
    // Department (for HOD/Principal)
    DEPARTMENT: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    
    // Profile
    PHONE: {
        type: DataTypes.STRING(15),
        allowNull: true
    },
    PROFILE_PICTURE: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    
    // Status
    ISACTIVE: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'ISACTIVE'  // Explicit column name
    },
    EMAIL_VERIFIED: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    
    // Security
    LASTLOGIN: {
        type: DataTypes.DATE,
        allowNull: true
    },
    LOGIN_ATTEMPTS: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    LOCKED_UNTIL: {
        type: DataTypes.DATE,
        allowNull: true
    },
    TWO_FACTOR_SECRET: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    TWO_FACTOR_ENABLED: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    
    // Preferences (stored as JSON)
    PREFERENCES: {
        type: DataTypes.JSON,
        defaultValue: {
            theme: 'light',
            language: 'en',
            notifications: {
                email: true,
                push: true
            }
        }
    }
}, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    timestamps: true,
    indexes: [
        { fields: ['USERNAME'] },
        { fields: ['EMAIL'] },
        { fields: ['ROLE'] }
    ],
    hooks: {
        beforeCreate: async (user) => {
            if (user.PASSWORD) {
                user.PASSWORD = await bcrypt.hash(user.PASSWORD, 12);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('PASSWORD')) {
                user.PASSWORD = await bcrypt.hash(user.PASSWORD, 12);
            }
        }
    }
});

module.exports = User;
