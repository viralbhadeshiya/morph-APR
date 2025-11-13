/**
 * Manual Cron Testing Script
 * Run this to manually trigger cron jobs for testing
 */
import reimbursementService from '../services/reimbursement.service';
import logger from '../utils/logger';

async function main() {
  const command = process.argv[2];

  console.log('\n=== APR Service - Manual Cron Test ===\n');

  try {
    switch (command) {
      case 'daily':
        console.log('Running daily reimbursement process...\n');
        const startTime = Date.now();
        await reimbursementService.processDailyReimbursements();
        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`\n✅ Completed in ${duration}s\n`);
        break;

      case 'sync':
        console.log('Running position sync...\n');
        await reimbursementService.syncAllPositions();
        console.log('\n✅ Sync completed\n');
        break;

      case 'test-single':
        console.log('Testing single market...\n');
        const config = (await import('../config')).default;
        const marketId = config.morpho.markets.compWETH_USDC;
        await reimbursementService.processMarketReimbursements(marketId, new Date());
        console.log('\n✅ Test completed\n');
        break;

      case 'help':
      default:
        console.log('Available commands:');
        console.log('  daily       - Run full daily reimbursement process');
        console.log('  sync        - Sync all positions from Morpho');
        console.log('  test-single - Test single market processing');
        console.log('\nUsage:');
        console.log('  npm run cron:test <command>');
        console.log('  docker-compose exec backend npm run cron:test <command>');
        console.log('');
        break;
    }
  } catch (error: any) {
    console.error('\n❌ Error:', error.message);
    logger.error('Manual cron test failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

main();

