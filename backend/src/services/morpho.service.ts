import { ethers } from 'ethers';
import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';

// GraphQL API endpoint
const MORPHO_GRAPHQL_API = 'https://api.morpho.org/graphql';

export interface MarketData {
  id: string;
  totalSupply: string;
  totalBorrow: string;
  supplyAPR: number;
  borrowAPR: number;
  utilizationRate: number;
  lastUpdate: number;
  loanAsset: {
    address: string;
    symbol: string;
    decimals: number;
  };
  collateralAsset: {
    address: string;
    symbol: string;
    decimals: number;
  };
}

export interface BorrowerPosition {
  borrower: string;
  marketId: string;
  borrowShares: string;
  borrowAssets: string;
  collateral: string;
  supplyShares: string;
}

export interface InterestRateData {
  borrowRate: bigint;
  borrowAPR: number;
}

export class MorphoService {
  private provider: ethers.JsonRpcProvider;
  private wallet?: ethers.Wallet;
  private graphqlEndpoint: string;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(config.blockchain.rpcUrl);
    this.graphqlEndpoint = MORPHO_GRAPHQL_API;

    // Initialize wallet if private key is provided and valid (for transactions only)
    const privateKey = config.blockchain.privateKey;
    if (privateKey && 
        privateKey !== '' && 
        !privateKey.includes('your_private_key') &&
        privateKey.startsWith('0x') &&
        privateKey.length === 66) {
      try {
        this.wallet = new ethers.Wallet(privateKey, this.provider);
        logger.info('Wallet initialized for transactions');
      } catch (error) {
        logger.warn('Invalid private key provided, wallet not initialized. Transactions will not be available.');
      }
    } else {
      logger.info('No valid private key provided, running in read-only mode');
    }
  }

  /**
   * Query Morpho GraphQL API
   */
  private async queryGraphQL(query: string, variables: any = {}): Promise<any> {
    try {
      const response = await axios.post(
        this.graphqlEndpoint,
        {
          query,
          variables,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000, // 30 second timeout
        }
      );

      if (response.data.errors) {
        logger.error('GraphQL errors:', response.data.errors);
        throw new Error(`GraphQL Error: ${JSON.stringify(response.data.errors)}`);
      }

      return response.data.data;
    } catch (error: any) {
      logger.error('Error querying Morpho GraphQL API:', {
        error: error.message,
        query: query.substring(0, 100),
      });
      throw error;
    }
  }

  /**
   * Fetch market data from Morpho GraphQL API
   */
  async getMarketData(marketId: string): Promise<MarketData> {
    try {
      const query = `
        query GetMarketData($chainId: Int!, $marketUniqueKey: String!) {
          marketByUniqueKey(chainId: $chainId, uniqueKey: $marketUniqueKey) {
            uniqueKey
            lltv
            oracleAddress
            irmAddress
            loanAsset {
              address
              symbol
              decimals
            }
            collateralAsset {
              address
              symbol
              decimals
            }
            state {
              borrowAssets
              supplyAssets
              borrowShares
              supplyShares
              borrowAssetsUsd
              supplyAssetsUsd
              liquidityAssets
              liquidityAssetsUsd
              utilization
              rateAtUTarget
              supplyApy
              borrowApy
              fee
            }
            dailyApys {
              netSupplyApy
              netBorrowApy
            }
          }
        }
      `;

      const data = await this.queryGraphQL(query, { 
        chainId: config.blockchain.chainId,
        marketUniqueKey: marketId 
      });

      if (!data.marketByUniqueKey) {
        throw new Error(`Market not found: ${marketId}`);
      }

      const market = data.marketByUniqueKey;
      const state = market.state;

      // Morpho API returns APY as decimal (e.g., 0.007166 = 0.7166%)
      const borrowAPR = state.borrowApy ? parseFloat(state.borrowApy) * 100 : 0;
      const supplyAPR = state.supplyApy ? parseFloat(state.supplyApy) * 100 : 0;
      
      // Utilization is already in percentage format
      const utilizationRate = state.utilization ? parseFloat(state.utilization) * 100 : 0;

      return {
        id: marketId,
        totalSupply: state.supplyAssets || '0',
        totalBorrow: state.borrowAssets || '0',
        supplyAPR: supplyAPR,
        borrowAPR: borrowAPR,
        utilizationRate: utilizationRate,
        lastUpdate: Date.now(), // Use current time as GraphQL doesn't provide lastUpdate
        loanAsset: {
          address: market.loanAsset.address,
          symbol: market.loanAsset.symbol,
          decimals: market.loanAsset.decimals,
        },
        collateralAsset: {
          address: market.collateralAsset?.address || '',
          symbol: market.collateralAsset?.symbol || '',
          decimals: market.collateralAsset?.decimals || 18,
        },
      };
    } catch (error: any) {
      logger.error(`Error fetching market data for ${marketId}:`, error);
      throw error;
    }
  }

  /**
   * Get borrower position from Morpho GraphQL API
   * Uses marketPositions query filtered by user address
   */
  async getBorrowerPosition(marketId: string, borrowerAddress: string): Promise<BorrowerPosition | null> {
    try {
      const query = `
        query GetBorrowerPosition($uniqueKey: String!, $chainIds: [Int!], $userAddress: String!) {
          marketPositions(
            where: {
              marketUniqueKey_in: [$uniqueKey]
              chainId_in: $chainIds
              userAddress_in: [$userAddress]
            }
            first: 1
          ) {
            items {
              user {
                address
              }
              market {
                uniqueKey
              }
              state {
                supplyShares
                borrowShares
                collateral
                supplyAssets
                borrowAssets
                supplyAssetsUsd
                borrowAssetsUsd
              }
            }
          }
        }
      `;

      const data = await this.queryGraphQL(query, {
        uniqueKey: marketId,
        chainIds: [config.blockchain.chainId],
        userAddress: borrowerAddress.toLowerCase(),
      });

      if (!data.marketPositions?.items || data.marketPositions.items.length === 0) {
        return null;
      }

      const position = data.marketPositions.items[0];
      const state = position.state;

      if (parseFloat(state?.borrowShares || '0') === 0) {
        return null;
      }

      return {
        borrower: borrowerAddress,
        marketId: marketId,
        borrowShares: state.borrowShares || '0',
        borrowAssets: state.borrowAssets || '0',
        collateral: state.collateral || '0',
        supplyShares: state.supplyShares || '0',
      };
    } catch (error: any) {
      logger.error(`Error fetching position for ${borrowerAddress} in market ${marketId}:`, error);
      return null;
    }
  }

  /**
   * Get all borrowers for a market from GraphQL API
   * Uses the correct query structure with marketUniqueKey_in and chainId_in
   */
  async getMarketBorrowers(marketId: string): Promise<string[]> {
    try {
      const query = `
        query GetMarketBorrowers($uniqueKey: String!, $chainIds: [Int!]) {
          marketPositions(
            orderBy: BorrowShares
            orderDirection: Desc
            where: {
              marketUniqueKey_in: [$uniqueKey]
              chainId_in: $chainIds
            }
            first: 1000
          ) {
            items {
              user {
                address
              }
              state {
                borrowShares
                borrowAssets
                borrowAssetsUsd
              }
            }
          }
        }
      `;

      const data = await this.queryGraphQL(query, { 
        uniqueKey: marketId,
        chainIds: [config.blockchain.chainId]
      });

      if (!data.marketPositions?.items) {
        logger.warn(`No borrowers found for market ${marketId}`);
        return [];
      }

      const borrowers = data.marketPositions.items
        .filter((pos: any) => parseFloat(pos.state?.borrowAssets || '0') > 0)
        .map((pos: any) => pos.user.address);

      logger.info(`Found ${borrowers.length} borrowers in market ${marketId}`);
      return borrowers;
    } catch (error: any) {
      logger.error(`Error fetching borrowers for market ${marketId}:`, error);
      return [];
    }
  }

  /**
   * Get asset price in USD (simplified version)
   * In production, you might want to use Chainlink or another oracle
   * For now, we use Morpho's market data which includes USD values
   */
  async getAssetPriceUSD(assetSymbol: string): Promise<number> {
    try {
      // For stablecoins, return 1.0
      if (['USDC', 'USDT', 'DAI'].includes(assetSymbol.toUpperCase())) {
        return 1.0;
      }

      // For other assets, you could fetch from an oracle or API
      // For now, return a default
      logger.warn(`Price for ${assetSymbol} not configured, using default`);
      return 1.0;
    } catch (error: any) {
      logger.error(`Error getting price for ${assetSymbol}:`, error);
      return 1.0; // Default fallback
    }
  }

  /**
   * Trigger on-chain reimbursement transaction
   * Note: This requires a valid private key and is the only method that uses on-chain calls
   */
  async triggerReimbursement(
    borrowerAddress: string,
    amount: string | bigint,
    marketId: string
  ): Promise<string> {
    try {
      // Convert amount to bigint if it's a string
      const amountBigInt = typeof amount === 'string' ? BigInt(amount) : amount;
      
      logger.info(`Triggering reimbursement for ${borrowerAddress}: ${amountBigInt.toString()}`);
      
      // For now, this is a placeholder as the actual reimbursement logic
      // depends on your specific contract implementation
      // You would need to implement the actual reimbursement contract call here
      
      // Example: If you have a reimbursement contract
      // const reimbursementContract = new ethers.Contract(
      //   config.morpho.reimbursementContractAddress,
      //   REIMBURSEMENT_ABI,
      //   this.wallet
      // );
      // const tx = await reimbursementContract.reimburse(borrowerAddress, amountBigInt, marketId);
      // await tx.wait();
      
      logger.info('Reimbursement transaction sent (simulated)');
      return 'simulated-tx-hash'; // Return actual tx hash in production
    } catch (error: any) {
      logger.error('Error triggering reimbursement:', error);
      throw error;
    }
  }

  /**
   * Check if service is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      // Check GraphQL API
      const query = `
        query HealthCheck {
          markets(first: 1) {
            items {
              uniqueKey
            }
          }
        }
      `;
      
      await this.queryGraphQL(query);
      
      // Check blockchain connection
      await this.provider.getBlockNumber();
      
      return true;
    } catch (error) {
      logger.error('Health check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
const morphoService = new MorphoService();
export default morphoService;
