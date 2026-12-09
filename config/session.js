const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const { sequelize } = require('./database');

const getSessionConfig = () => {
    const isProduction = process.env.NODE_ENV === 'production';
    
    // Create session store
    const sessionStore = new SequelizeStore({
        db: sequelize,
        tableName: 'sessions',
        checkExpirationInterval: 15 * 60 * 1000, // Clean up expired sessions every 15 minutes
        expiration: 24 * 60 * 60 * 1000 // 1 day
    });
    
    // Sync session table
    sessionStore.sync();
    
    return {
        secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
        resave: false,
        saveUninitialized: false,
        store: sessionStore,
        cookie: {
            secure: isProduction, // HTTPS only in production
            httpOnly: true,
            maxAge: parseInt(process.env.SESSION_TIMEOUT) || 3600000, // 1 hour default
            sameSite: 'lax'
        },
        name: 'attendpro.sid' // Custom session name
    };
};

module.exports = { getSessionConfig };
