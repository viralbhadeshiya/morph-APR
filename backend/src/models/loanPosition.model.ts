import pool from '../database/pool';
import logger from '../utils/logger';

export interface LoanPosition {
  id: number;
  borrower_id: number;
  market_id: string;
  principal: string;
  collateral: string;
  shares: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface LoanPositionWithDetails extends LoanPosition {
  borrower_address: string;
  market_name: string;
}

export class LoanPositionModel {
  /**
   * Create or update a loan position
   */
  static async upsert(data: {
    borrowerId: number;
    marketId: string;
    principal: string;
    collateral: string;
    shares: string;
    isActive: boolean;
  }): Promise<LoanPosition> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO loan_positions (borrower_id, market_id, principal, collateral, shares, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (borrower_id, market_id)
         DO UPDATE SET
           principal = EXCLUDED.principal,
           collateral = EXCLUDED.collateral,
           shares = EXCLUDED.shares,
           is_active = EXCLUDED.is_active,
           updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [data.borrowerId, data.marketId, data.principal, data.collateral, data.shares, data.isActive]
      );

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Get all active loan positions
   */
  static async findAllActive(): Promise<LoanPositionWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         lp.*,
         b.address as borrower_address,
         m.name as market_name
       FROM loan_positions lp
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE lp.is_active = true
       ORDER BY lp.updated_at DESC`
    );
    return result.rows;
  }

  /**
   * Get active positions for a specific market
   */
  static async findByMarket(marketId: string): Promise<LoanPositionWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         lp.*,
         b.address as borrower_address,
         m.name as market_name
       FROM loan_positions lp
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE lp.market_id = $1 AND lp.is_active = true
       ORDER BY lp.updated_at DESC`,
      [marketId]
    );
    return result.rows;
  }

  /**
   * Get active positions for a specific borrower
   */
  static async findByBorrower(borrowerId: number): Promise<LoanPositionWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         lp.*,
         b.address as borrower_address,
         m.name as market_name
       FROM loan_positions lp
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE lp.borrower_id = $1 AND lp.is_active = true
       ORDER BY lp.updated_at DESC`,
      [borrowerId]
    );
    return result.rows;
  }

  /**
   * Get a specific loan position
   */
  static async findById(id: number): Promise<LoanPosition | null> {
    const result = await pool.query('SELECT * FROM loan_positions WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  /**
   * Get position by borrower and market
   */
  static async findByBorrowerAndMarket(
    borrowerId: number,
    marketId: string
  ): Promise<LoanPosition | null> {
    const result = await pool.query(
      'SELECT * FROM loan_positions WHERE borrower_id = $1 AND market_id = $2',
      [borrowerId, marketId]
    );
    return result.rows[0] || null;
  }

  /**
   * Mark position as inactive
   */
  static async deactivate(id: number): Promise<void> {
    await pool.query(
      'UPDATE loan_positions SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );
    logger.info(`Deactivated loan position: ${id}`);
  }

  /**
   * Get count of active positions
   */
  static async countActive(): Promise<number> {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM loan_positions WHERE is_active = true'
    );
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * Get count by market
   */
  static async countByMarket(marketId: string): Promise<number> {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM loan_positions WHERE market_id = $1 AND is_active = true',
      [marketId]
    );
    return parseInt(result.rows[0].count, 10);
  }
}

