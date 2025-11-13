import { Request, Response } from 'express';
import { LoanPositionModel } from '../models/loanPosition.model';
import { InterestHistoryModel } from '../models/interestHistory.model';
import { ReimbursementModel } from '../models/reimbursement.model';
import logger from '../utils/logger';

/**
 * Get all active borrowers with their positions
 */
export async function getAllBorrowers(req: Request, res: Response): Promise<void> {
  try {
    const positions = await LoanPositionModel.findAllActive();

    const borrowers = positions.map(position => ({
      address: position.borrower_address,
      marketId: position.market_id,
      marketName: position.market_name,
      principal: parseFloat(position.principal),
      collateral: parseFloat(position.collateral),
      isActive: position.is_active,
      lastUpdated: position.updated_at,
    }));

    res.json({
      success: true,
      data: borrowers,
      count: borrowers.length,
    });
  } catch (error) {
    logger.error('Error fetching borrowers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch borrowers',
    });
  }
}

/**
 * Get borrower details including position and history
 */
export async function getBorrowerDetails(req: Request, res: Response): Promise<void> {
  try {
    const { address } = req.params;

    const { BorrowerModel } = await import('../models/borrower.model');
    const borrower = await BorrowerModel.findByAddress(address);

    if (!borrower) {
      res.status(404).json({
        success: false,
        error: 'Borrower not found',
      });
      return;
    }

    // Get positions
    const positions = await LoanPositionModel.findByBorrower(borrower.id);

    // Get interest history for each position
    const positionsWithHistory = await Promise.all(
      positions.map(async (position) => {
        const history = await InterestHistoryModel.findByLoanPosition(position.id, 30);
        return {
          ...position,
          interestHistory: history,
        };
      })
    );

    // Get reimbursements
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const allReimbursements = await ReimbursementModel.findByDateRange(thirtyDaysAgo, new Date());
    const borrowerReimbursements = allReimbursements.filter(
      r => r.borrower_address.toLowerCase() === address.toLowerCase()
    );

    res.json({
      success: true,
      data: {
        address: borrower.address,
        positions: positionsWithHistory,
        reimbursements: borrowerReimbursements,
      },
    });
  } catch (error) {
    logger.error('Error fetching borrower details:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch borrower details',
    });
  }
}

/**
 * Get borrowers by market
 */
export async function getBorrowersByMarket(req: Request, res: Response): Promise<void> {
  try {
    const { marketId } = req.params;

    const positions = await LoanPositionModel.findByMarket(marketId);

    const borrowers = positions.map(position => ({
      address: position.borrower_address,
      principal: parseFloat(position.principal),
      collateral: parseFloat(position.collateral),
      isActive: position.is_active,
      lastUpdated: position.updated_at,
    }));

    res.json({
      success: true,
      data: borrowers,
      count: borrowers.length,
    });
  } catch (error) {
    logger.error('Error fetching borrowers by market:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch borrowers by market',
    });
  }
}

