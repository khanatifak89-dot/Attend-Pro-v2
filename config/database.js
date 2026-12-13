const { Sequelize } = require('sequelize');
const logger = require('../utils/logger');

// Database configuration
const dbConfig = {
    dialect: process.env.DB_TYPE || 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || (process.env.DB_TYPE === 'postgres' ? 5432 : 3306),
    database: process.env.DB_NAME || 'attendpro',
    username: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    
    // Connection pool settings
    pool: {
        max: parseInt(process.env.DB_POOL_MAX) || 10,
        min: parseInt(process.env.DB_POOL_MIN) || 0,
        acquire: 30000,
        idle: 10000
    },
    
    // Logging
    logging: process.env.NODE_ENV === 'development' ? (msg) => logger.debug(msg) : false,
    
    // Timezone - IST (India Standard Time)
    timezone: '+05:30',
    
    // Define options
    define: {
        timestamps: true,
        underscored: false,
        freezeTableName: true
    }
};

// Create Sequelize instance
const sequelize = new Sequelize(dbConfig);

// Test connection
const connectDatabase = async () => {
    try {
        await sequelize.authenticate();
        logger.info('✅ Database connected successfully');
        logger.info(`📊 Database: ${dbConfig.dialect} - ${dbConfig.database}`);
        
        // Sync models in development (be careful in production!)
        if (process.env.NODE_ENV === 'development' && process.env.DB_SYNC === 'true') {
            await sequelize.sync({ alter: false });
            logger.info('✅ Database models synchronized');
        }
        
    } catch (error) {
        logger.error('❌ Database connection failed:', error);
        throw error;
    }
};

// Create indexes (handled by Sequelize model definitions)
const createIndexes = async () => {
    try {
        logger.info('✅ Database indexes created (handled by Sequelize)');
    } catch (error) {
        logger.error('Error creating indexes:', error);
    }
};

module.exports = { sequelize, connectDatabase, createIndexes };
