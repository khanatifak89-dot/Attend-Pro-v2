require('dotenv').config();
const { sequelize } = require('../config/database');
const models = require('../models');

async function syncDatabase() {
    try {
        console.log('🔄 Syncing database with Sequelize models...');
        
        // Force sync - this will drop and recreate all tables
        await sequelize.sync({ force: true });
        
        console.log('✅ Database synced successfully!');
        console.log('📊 Creating admin user...');
        
        // Create admin user
        const User = models.User;
        await User.create({
            USERNAME: 'admin',
            PASSWORD: 'admin123',
            FULLNAME: 'System Administrator',
            EMAIL: 'admin@attendpro.com',
            ROLE: 'admin',
            DEPARTMENT: 'Administration',
            ISACTIVE: true
        });
        
        console.log('✅ Admin user created!');
        console.log('\n📝 Login credentials:');
        console.log('   Username: admin');
        console.log('   Password: admin123');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error syncing database:', error);
        process.exit(1);
    }
}

syncDatabase();
