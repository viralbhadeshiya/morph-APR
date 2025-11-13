import config from '../config';
import logger from '../utils/logger';
import morphoService from './morpho.service';
import { BorrowerModel } from '../models/borrower.model';
import { LoanPositionModel } from '../models/loanPosition.model';
import { InterestHistoryModel } from '../models/interestHistory.model';
import { ReimbursementModel } from '../models/reimbursement.model';
import { AlertModel } from '../models/alert.model';
import { calculateReimbursement, convertToUSD, isThresholdExceeded } from '../utils/calculations';

export class ReimbursementService {
  private capAPR: number;
  private reimbursementThreshold: number;

  constructor() {
    this.capAPR = config.apr.capPercentage;
    this.reimbursementThreshold = config.apr.reimbursementThresholdUSD;
  }

  /**
   * Main function to process daily reimbursements for all markets
   */
  async processDailyReimbursements(): Promise<void> {
    logger.info('Starting daily reimbursement process...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
      const markets = Object.entries(config.morpho.markets);
      
      for (const [marketName, marketId] of markets) {
        logger.info(`Processing market: ${marketName} (${marketId})`);
        await this.processMarketReimbursements(marketId, today);
      }

      // Check for alerts
      await this.checkAndCreateAlerts(today);

      logger.info('Daily reimbursement process completed successfully');
    } catch (error) {
      logger.error('Error in daily reimbursement process:', error);
      throw error;
    }
  }

  /**
   * Process reimbursements for a specific market
   */
  async processMarketReimbursements(marketId: string, date: Date): Promise<void> {
    try {
      // Fetch market data
      const marketData = await morphoService.getMarketData(marketId);
      const currentAPR = marketData.borrowAPR;
      
      logger.info(`Market APR: ${currentAPR.toFixed(2)}% (Cap: ${config.apr.capPercentage}%)`);

      // Get all borrowers in this market
      const borrowerAddresses = await morphoService.getMarketBorrowers(marketId);
      logger.info(`Found ${borrowerAddresses.length} borrowers in market`);

      if (borrowerAddresses.length === 0) {
        return;
      }

      for (const borrowerAddress of borrowerAddresses) {
        await this.processBorrowerReimbursement(
          borrowerAddress,
          marketId,
          currentAPR,
          date
        );
      }
    } catch (error: any) {
      logger.error(`Error processing market ${marketId}:`, error);
      throw error;
    }
  }

  /**
   * Process reimbursement for a specific borrower
   */
  async processBorrowerReimbursement(
    borrowerAddress: string,
    marketId: string,
    currentAPR: number,
    date: Date
  ): Promise<void> {
    try {
      // Get borrower position
      const position = await morphoService.getBorrowerPosition(marketId, borrowerAddress);
      
      if (!position || parseFloat(position.borrowAssets) === 0) {
        return; // No active position
      }

      // Get or create borrower in database
      const borrower = await BorrowerModel.findOrCreate(borrowerAddress);

      // Update loan position
      const loanPosition = await LoanPositionModel.upsert({
        borrowerId: borrower.id,
        marketId,
        principal: position.borrowAssets,
        collateral: position.collateral,
        shares: position.borrowShares,
        isActive: true,
      });

      const principal = parseFloat(position.borrowAssets);

      // Calculate interest and reimbursement
      const dailyInterestAccrued = (principal * currentAPR) / 36500;
      const dailyInterestCapped = (principal * this.capAPR) / 36500;
      const excessInterest = calculateReimbursement(principal, currentAPR, this.capAPR);

      // Record interest history
      const interestHistory = await InterestHistoryModel.create({
        loanPositionId: loanPosition.id,
        date,
        currentAPR,
        cappedAPR: this.capAPR,
        interestAccrued: dailyInterestAccrued.toString(),
        interestCapped: dailyInterestCapped.toString(),
        excessInterest: excessInterest.toString(),
        principalSnapshot: principal.toString(),
      });

      // Only create reimbursement if there's excess interest
      if (excessInterest > 0) {
        // Get market data to get loan asset decimals
        const marketData = await morphoService.getMarketData(marketId);
        const decimals = marketData.loanAsset.decimals;
        
        // Convert to smallest unit (wei) - multiply by 10^decimals and floor to integer
        const excessInterestWei = Math.floor(excessInterest * Math.pow(10, decimals));
        
        // Get asset price (simplified - assumes loan asset is USDC or similar)
        const assetPrice = await morphoService.getAssetPriceUSD('USDC');
        const excessInterestUSD = convertToUSD(excessInterest, assetPrice);

        // Create reimbursement entry
        const reimbursement = await ReimbursementModel.create({
          loanPositionId: loanPosition.id,
          interestHistoryId: interestHistory.id,
          amount: excessInterestWei.toString(),
          amountUSD: excessInterestUSD.toString(),
        });

        logger.info(
          `Reimbursement created for ${borrowerAddress}: ${excessInterest.toFixed(6)} (~$${excessInterestUSD.toFixed(2)})`
        );

        // Trigger actual reimbursement transaction (pass wei amount as integer string)
        await this.executeReimbursement(reimbursement.id, borrowerAddress, excessInterestWei.toString(), marketId);
      }
    } catch (error) {
      logger.error(`Error processing borrower ${borrowerAddress}:`, error);
    }
  }

  /**
   * Execute the actual reimbursement transaction
   */
  async executeReimbursement(
    reimbursementId: number,
    borrowerAddress: string,
    amount: string,
    marketId: string
  ): Promise<void> {
    try {
      // Update status to processing
      await ReimbursementModel.updateStatus(reimbursementId, 'processing');

      // Trigger reimbursement transaction
      const txHash = await morphoService.triggerReimbursement(borrowerAddress, amount, marketId);

      // Update status to completed
      await ReimbursementModel.updateStatus(reimbursementId, 'completed', txHash);
      
      logger.info(`Reimbursement executed successfully. TX: ${txHash}`);
    } catch (error) {
      logger.error('Error executing reimbursement:', error);
      
      // Update status to failed
      await ReimbursementModel.updateStatus(
        reimbursementId,
        'failed',
        undefined,
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }

  /**
   * Check conditions and create alerts if necessary
   */
  async checkAndCreateAlerts(date: Date): Promise<void> {
    try {
      // Check total reimbursement threshold
      const { totalUSD } = await ReimbursementModel.getTotalReimbursement(date);
      
      if (isThresholdExceeded(totalUSD, this.reimbursementThreshold)) {
        const alert = await AlertModel.createIfNotExists({
          alertType: 'high_reimbursement',
          severity: 'warning',
          message: `Total daily reimbursement ($${totalUSD.toFixed(2)}) exceeded threshold ($${this.reimbursementThreshold})`,
        });
        
        if (alert) {
          logger.info(`Created high_reimbursement alert: $${totalUSD.toFixed(2)}`);
        }
      }

      // Check markets with high APRs
      const markets = Object.entries(config.morpho.markets);
      
      for (const [marketName, marketId] of markets) {
        const marketData = await morphoService.getMarketData(marketId);
        const currentAPR = marketData.borrowAPR;

        // Alert if APR is more than 2x the cap
        if (currentAPR > this.capAPR * 2) {
          const alert = await AlertModel.createIfNotExists({
            marketId,
            alertType: 'high_apr',
            severity: 'critical',
            message: `Market ${marketName} has APR ${currentAPR.toFixed(2)}% (>2x cap of ${this.capAPR}%)`,
          });
          
          if (alert) {
            logger.info(`Created high_apr alert for ${marketName}: ${currentAPR.toFixed(2)}%`);
          }
        }

        // Alert if utilization is very high
        if (marketData.utilizationRate > 95) {
          const alert = await AlertModel.createIfNotExists({
            marketId,
            alertType: 'high_utilization',
            severity: 'warning',
            message: `Market ${marketName} has high utilization: ${marketData.utilizationRate.toFixed(2)}%`,
          });
          
          if (alert) {
            logger.info(`Created high_utilization alert for ${marketName}: ${marketData.utilizationRate.toFixed(2)}%`);
          }
        }
      }
    } catch (error) {
      logger.error('Error checking alerts:', error);
    }
  }

  /**
   * Sync all borrower positions from on-chain
   */
  async syncAllPositions(): Promise<void> {
    logger.info('Syncing all borrower positions from on-chain...');

    try {
      const markets = Object.entries(config.morpho.markets);

      for (const [marketName, marketId] of markets) {
        logger.info(`Syncing positions for market: ${marketName}`);
        
        const borrowerAddresses = await morphoService.getMarketBorrowers(marketId);
        
        for (const borrowerAddress of borrowerAddresses) {
          const position = await morphoService.getBorrowerPosition(marketId, borrowerAddress);
          
          if (!position) continue;

          const borrower = await BorrowerModel.findOrCreate(borrowerAddress);
          
          await LoanPositionModel.upsert({
            borrowerId: borrower.id,
            marketId,
            principal: position.borrowAssets,
            collateral: position.collateral,
            shares: position.borrowShares,
            isActive: parseFloat(position.borrowAssets) > 0,
          });
        }
      }

      logger.info('Position sync completed');
    } catch (error) {
      logger.error('Error syncing positions:', error);
      throw error;
    }
  }
}

export default new ReimbursementService();

