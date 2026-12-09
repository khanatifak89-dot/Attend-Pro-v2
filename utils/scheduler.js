const { autoMarkAbsent } = require('./autoMarkAbsent');
const logger = require('./logger');

/**
 * Schedule auto-mark absent to run daily
 * Runs at 11:59 PM every day
 */
function startScheduler() {
    // Check if auto-mark is enabled
    const isEnabled = process.env.AUTO_MARK_ABSENT === 'true';
    
    if (!isEnabled) {
        logger.info('Auto-mark absent scheduler is disabled');
        return;
    }
    
    logger.info('Auto-mark absent scheduler started');
    
    // Run daily at 11:59 PM
    const scheduleTime = process.env.AUTO_MARK_TIME || '23:59';
    const [hours, minutes] = scheduleTime.split(':').map(Number);
    
    // Calculate time until next run
    function scheduleNextRun() {
        const now = new Date();
        const scheduledTime = new Date();
        scheduledTime.setHours(hours, minutes, 0, 0);
        
        // If scheduled time has passed today, schedule for tomorrow
        if (scheduledTime <= now) {
            scheduledTime.setDate(scheduledTime.getDate() + 1);
        }
        
        const timeUntilRun = scheduledTime - now;
        
        logger.info('Next auto-mark absent scheduled', {
            scheduledTime: scheduledTime.toISOString(),
            timeUntilRun: Math.round(timeUntilRun / 1000 / 60) + ' minutes'
        });
        
        setTimeout(async () => {
            try {
                logger.info('Running scheduled auto-mark absent');
                const result = await autoMarkAbsent();
                logger.info('Scheduled auto-mark absent completed', result);
            } catch (error) {
                logger.error('Scheduled auto-mark absent failed', error);
            }
            
            // Schedule next run
            scheduleNextRun();
        }, timeUntilRun);
    }
    
    // Start scheduling
    scheduleNextRun();
}

/**
 * Run auto-mark immediately (for testing)
 */
async function runAutoMarkNow() {
    try {
        logger.info('Running manual auto-mark absent');
        const result = await autoMarkAbsent();
        logger.info('Manual auto-mark absent completed', result);
        return result;
    } catch (error) {
        logger.error('Manual auto-mark absent failed', error);
        throw error;
    }
}

module.exports = {
    startScheduler,
    runAutoMarkNow
};
