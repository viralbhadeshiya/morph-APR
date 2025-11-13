import pool from './pool';
import config from '../config';
import logger from '../utils/logger';

async function seedDatabase() {
  const client = await pool.connect();
  
  try {
    logger.info('Starting database seeding...');
    
    await client.query('BEGIN');

  // Insert markets
  const markets = [
    {
      id: config.morpho.markets.compWETH_USDC,
      name: 'compWETH/USDC',
      collateral_asset: 'compWETH',
      loan_asset: 'USDC',
      lltv: 85.0,
    },
    {
      id: config.morpho.markets.wstETH_WETH,
      name: 'wstETH/WETH',
      collateral_asset: 'wstETH',
      loan_asset: 'WETH',
      lltv: 91.5,
    },
    {
      id: config.morpho.markets.Test_Market,
      name: 'Test Market',
      collateral_asset: 'test-collateral',
      loan_asset: 'test-loan',
      lltv: 80.0,
    },
  ];

    for (const market of markets) {
      await client.query(
        `INSERT INTO markets (id, name, collateral_asset, loan_asset, lltv)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           collateral_asset = EXCLUDED.collateral_asset,
           loan_asset = EXCLUDED.loan_asset,
           lltv = EXCLUDED.lltv,
           updated_at = CURRENT_TIMESTAMP`,
        [market.id, market.name, market.collateral_asset, market.loan_asset, market.lltv]
      );
    }

    await client.query('COMMIT');
    logger.info('Database seeding completed successfully');
    process.exit(0);
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    client.release();
  }
}

seedDatabase();

