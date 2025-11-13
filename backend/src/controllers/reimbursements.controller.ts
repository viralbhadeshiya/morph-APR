import { Request, Response } from 'express';
import { ReimbursementModel } from '../models/reimbursement.model';
import logger from '../utils/logger';

/**
 * Get reimbursement history with filters
 */
export async function getReimbursements(req: Request, res: Response): Promise<void> {
  try {
    const { startDate, endDate, status, marketId, limit } = req.query;

    let reimbursements;

    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      reimbursements = await ReimbursementModel.findByDateRange(start, end);
    } else {
      const limitNum = limit ? parseInt(limit as string) : 50;
      reimbursements = await ReimbursementModel.findRecent(limitNum);
    }

    // Apply filters
    if (status) {
      reimbursements = reimbursements.filter(r => r.status === status);
    }

    if (marketId) {
      reimbursements = reimbursements.filter(r => r.market_id === marketId);
    }

    // Format response
    const formattedReimbursements = reimbursements.map(r => ({
      id: r.id,
      borrowerAddress: r.borrower_address,
      marketId: r.market_id,
      marketName: r.market_name,
      amount: parseFloat(r.amount),
      amountUSD: r.amount_usd ? parseFloat(r.amount_usd) : null,
      status: r.status,
      transactionHash: r.transaction_hash,
      errorMessage: r.error_message,
      createdAt: r.created_at,
      processedAt: r.processed_at,
    }));

    res.json({
      success: true,
      data: formattedReimbursements,
      count: formattedReimbursements.length,
    });
  } catch (error) {
    logger.error('Error fetching reimbursements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reimbursements',
    });
  }
}

/**
 * Get pending reimbursements
 */
export async function getPendingReimbursements(req: Request, res: Response): Promise<void> {
  try {
    const reimbursements = await ReimbursementModel.findPending();

    const formattedReimbursements = reimbursements.map(r => ({
      id: r.id,
      borrowerAddress: r.borrower_address,
      marketId: r.market_id,
      marketName: r.market_name,
      amount: parseFloat(r.amount),
      amountUSD: r.amount_usd ? parseFloat(r.amount_usd) : null,
      createdAt: r.created_at,
    }));

    res.json({
      success: true,
      data: formattedReimbursements,
      count: formattedReimbursements.length,
    });
  } catch (error) {
    logger.error('Error fetching pending reimbursements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending reimbursements',
    });
  }
}

/**
 * Get failed reimbursements
 */
export async function getFailedReimbursements(req: Request, res: Response): Promise<void> {
  try {
    const reimbursements = await ReimbursementModel.findFailed();

    const formattedReimbursements = reimbursements.map(r => ({
      id: r.id,
      borrowerAddress: r.borrower_address,
      marketId: r.market_id,
      marketName: r.market_name,
      amount: parseFloat(r.amount),
      amountUSD: r.amount_usd ? parseFloat(r.amount_usd) : null,
      errorMessage: r.error_message,
      createdAt: r.created_at,
      processedAt: r.processed_at,
    }));

    res.json({
      success: true,
      data: formattedReimbursements,
      count: formattedReimbursements.length,
    });
  } catch (error) {
    logger.error('Error fetching failed reimbursements:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch failed reimbursements',
    });
  }
}

/**
 * Get reimbursement statistics
 */
export async function getReimbursementStats(req: Request, res: Response): Promise<void> {
  try {
    const { days } = req.query;
    const daysNum = days ? parseInt(days as string) : 30;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysNum);

    const statsByMarket = await ReimbursementModel.getStatsByMarket(startDate, endDate);

    const formattedStats = statsByMarket.map(stat => ({
      marketId: stat.market_id,
      marketName: stat.market_name,
      reimbursementCount: parseInt(stat.reimbursement_count),
      totalAmount: parseFloat(stat.total_amount),
      totalAmountUSD: parseFloat(stat.total_amount_usd),
    }));

    // Calculate totals
    const totals = formattedStats.reduce(
      (acc, stat) => ({
        count: acc.count + stat.reimbursementCount,
        totalAmount: acc.totalAmount + stat.totalAmount,
        totalAmountUSD: acc.totalAmountUSD + stat.totalAmountUSD,
      }),
      { count: 0, totalAmount: 0, totalAmountUSD: 0 }
    );

    res.json({
      success: true,
      data: {
        period: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          days: daysNum,
        },
        totals,
        byMarket: formattedStats,
      },
    });
  } catch (error) {
    logger.error('Error fetching reimbursement stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reimbursement stats',
    });
  }
}

