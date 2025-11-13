import { Request, Response } from 'express';
import { LoanPositionModel } from '../models/loanPosition.model';
import { InterestHistoryModel } from '../models/interestHistory.model';
import { ReimbursementModel } from '../models/reimbursement.model';
import { AlertModel } from '../models/alert.model';
import config from '../config';
import logger from '../utils/logger';
import morphoService from '../services/morpho.service';

/**
 * Get overview metrics
 */
export async function getOverviewMetrics(req: Request, res: Response): Promise<void> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get active borrower counts
    const totalActiveBorrowers = await LoanPositionModel.countActive();
    
    // Get positions above cap (check today's data)
    const positionsAboveCap = await InterestHistoryModel.findPositionsAboveCap(today);
    const borrowersAboveCap = positionsAboveCap.length;
    const borrowersUnderCap = totalActiveBorrowers - borrowersAboveCap;

    // Get daily reimbursement (today's data)
    const { totalUSD: dailyReimbursementUSD } = await ReimbursementModel.getTotalReimbursement(today);

    // Get total reimbursed (last 30 days)
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const reimbursements30d = await ReimbursementModel.findByDateRange(thirtyDaysAgo, tomorrow);
    const totalReimbursed30d = reimbursements30d
      .filter(r => r.status === 'completed')
      .reduce((sum, r) => sum + parseFloat(r.amount_usd || '0'), 0);

    // Get alert counts
    const alertCounts = await AlertModel.countBySeverity();
    const alerts = {
      critical: alertCounts.find(a => a.severity === 'critical')?.count || 0,
      warning: alertCounts.find(a => a.severity === 'warning')?.count || 0,
      info: alertCounts.find(a => a.severity === 'info')?.count || 0,
    };

    res.json({
      success: true,
      data: {
        borrowers: {
          total: totalActiveBorrowers,
          underCap: borrowersUnderCap,
          aboveCap: borrowersAboveCap,
        },
        reimbursements: {
          dailyUSD: dailyReimbursementUSD,
          last30DaysUSD: totalReimbursed30d,
        },
        alerts,
        aprCap: config.apr.capPercentage,
      },
    });
  } catch (error) {
    logger.error('Error fetching overview metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch overview metrics',
    });
  }
}

/**
 * Get per-market metrics
 */
export async function getMarketMetrics(req: Request, res: Response): Promise<void> {
  try {
    const markets = Object.entries(config.morpho.markets);
    const marketMetrics = [];

    for (const [marketName, marketId] of markets) {
      // Get on-chain data
      const marketData = await morphoService.getMarketData(marketId);
      
      // Get borrower count
      const borrowerCount = await LoanPositionModel.countByMarket(marketId);

      // Get yesterday's excess interest
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);
      
      const excessInterestData = await InterestHistoryModel.getExcessInterestByMarket(yesterday);
      const marketExcess = excessInterestData.find(e => e.market_id === marketId);
      
      // Get reimbursement stats (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const reimbursementStats = await ReimbursementModel.getStatsByMarket(sevenDaysAgo, new Date());
      const marketReimbursement = reimbursementStats.find(r => r.market_id === marketId);

      // Check for alerts
      const isAboveDoubleCap = marketData.borrowAPR > config.apr.capPercentage * 2;

      marketMetrics.push({
        id: marketId,
        name: marketName,
        totalSupply: parseFloat(marketData.totalSupply),
        totalBorrow: parseFloat(marketData.totalBorrow),
        borrowAPR: marketData.borrowAPR,
        supplyAPR: marketData.supplyAPR,
        utilizationRate: marketData.utilizationRate,
        activeBorrowers: borrowerCount,
        yesterdayExcessInterest: marketExcess?.total_excess_interest || 0,
        last7DaysReimbursementUSD: parseFloat(marketReimbursement?.total_amount_usd || '0'),
        isAboveDoubleCap,
        aprCap: config.apr.capPercentage,
      });
    }

    res.json({
      success: true,
      data: marketMetrics,
    });
  } catch (error) {
    logger.error('Error fetching market metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market metrics',
    });
  }
}

/**
 * Get historical reimbursement data
 */
export async function getReimbursementHistory(req: Request, res: Response): Promise<void> {
  try {
    const days = parseInt(req.query.days as string) || 30;
    
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);
    
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days);

    const history = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const { totalUSD } = await ReimbursementModel.getTotalReimbursement(currentDate);
      
      history.push({
        date: currentDate.toISOString().split('T')[0],
        totalUSD,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    res.json({
      success: true,
      data: history,
    });
  } catch (error) {
    logger.error('Error fetching reimbursement history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reimbursement history',
    });
  }
}

/**
 * Get APR trends
 */
export async function getAPRTrends(req: Request, res: Response): Promise<void> {
  try {
    const days = parseInt(req.query.days as string) || 7;
    const marketId = req.query.marketId as string;

    // For now, return current APR data
    // In production, you'd store historical snapshots
    const markets = marketId 
      ? [[marketId, marketId]] 
      : Object.entries(config.morpho.markets);

    const trends = [];

    for (const [marketName, mid] of markets) {
      const marketData = await morphoService.getMarketData(mid);
      
      trends.push({
        marketId: mid,
        marketName: typeof marketName === 'string' ? marketName : mid,
        currentAPR: marketData.borrowAPR,
        aprCap: config.apr.capPercentage,
      });
    }

    res.json({
      success: true,
      data: trends,
    });
  } catch (error) {
    logger.error('Error fetching APR trends:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch APR trends',
    });
  }
}

