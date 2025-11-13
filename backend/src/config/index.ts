import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'apr_user',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'apr_service',
    connectionString: process.env.DATABASE_URL,
  },

  // Blockchain
  blockchain: {
    rpcUrl: process.env.POLYGON_RPC_URL || 'https://polygon-rpc.com',
    chainId: parseInt(process.env.POLYGON_CHAIN_ID || '137', 10),
    privateKey: process.env.PRIVATE_KEY || '',
  },

  // Morpho Markets on Polygon
  morpho: {
    // Market IDs - Active Polygon markets with borrowers (APR > 0.5%)
    markets: {
      compWETH_USDC: '0xd1485762dd5256b99530b6b07ab9d20c8d31b605dd5f27ad0c6dec2a18179ac6', // 3.44% APR, $1.5M borrowed
      wstETH_WETH: '0xb8ae474af3b91c8143303723618b31683b52e9c86566aa54c06f0bc27906bcae', // 1.78% APR, $4.1M borrowed
      Test_Market: '0xb609b3e6ec3633a29fd3c48886d5f7d23d44b98bccb709f98194862f2e730e5f', // 4.08% APR (test tokens)
    },
    // Morpho Blue contract address on Polygon
    morphoBlueAddress: '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb',
    // GraphQL API endpoint - Official Morpho API
    apiUrl: process.env.MORPHO_API_URL || 'https://api.morpho.org/graphql',
  },

  // APR Configuration
  apr: {
    capPercentage: parseFloat(process.env.APR_CAP_PERCENTAGE || '10'),
    reimbursementThresholdUSD: parseFloat(process.env.REIMBURSEMENT_THRESHOLD_USD || '10000'),
  },

  // Cron Schedule
  cronSchedule: process.env.CRON_SCHEDULE || '0 0 * * *', // Daily at midnight
};

export default config;

