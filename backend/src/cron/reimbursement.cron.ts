import cron from 'node-cron';
import config from '../config';
import logger from '../utils/logger';
import reimbursementService from '../services/reimbursement.service';

/**
 * Daily reimbursement cron job
 * Runs based on the schedule defined in config (default: daily at midnight)
 */
export function setupReimbursementCron(): void {
  logger.info(`Setting up reimbursement cron with schedule: ${config.cronSchedule}`);

  cron.schedule(config.cronSchedule, async () => {
    logger.info('Cron job triggered: Daily reimbursement process');
    
    try {
      await reimbursementService.processDailyReimbursements();
      logger.info('Cron job completed successfully');
    } catch (error) {
      logger.error('Cron job failed:', error);
    }
  });

  logger.info('Reimbursement cron job scheduled successfully');
}

/**
 * Position sync cron job
 * Runs every 4 hours to sync on-chain positions
 */
export function setupPositionSyncCron(): void {
  logger.info('Setting up position sync cron (every 4 hours)');

  cron.schedule('0 */4 * * *', async () => {
    logger.info('Cron job triggered: Position sync');
    
    try {
      await reimbursementService.syncAllPositions();
      logger.info('Position sync completed successfully');
    } catch (error) {
      logger.error('Position sync failed:', error);
    }
  });

  logger.info('Position sync cron job scheduled successfully');
}

/**
 * Alert cleanup cron job
 * Runs daily at 3 AM to clean up old resolved alerts
 */
export function setupAlertCleanupCron(): void {
  logger.info('Setting up alert cleanup cron (daily at 3 AM)');

  cron.schedule('0 3 * * *', async () => {
    logger.info('Cron job triggered: Alert cleanup');
    
    try {
      const { AlertModel } = await import('../models/alert.model');
      const deleted = await AlertModel.cleanupOld(30);
      logger.info(`Cleaned up ${deleted} old alerts`);
    } catch (error) {
      logger.error('Alert cleanup failed:', error);
    }
  });

  logger.info('Alert cleanup cron job scheduled successfully');
}

