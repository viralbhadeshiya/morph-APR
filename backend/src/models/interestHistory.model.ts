import pool from '../database/pool';

export interface InterestHistory {
  id: number;
  loan_position_id: number;
  date: Date;
  current_apr: string;
  capped_apr: string;
  interest_accrued: string;
  interest_capped: string;
  excess_interest: string;
  principal_snapshot: string;
  created_at: Date;
}

export class InterestHistoryModel {
  /**
   * Create interest history entry
   */
  static async create(data: {
    loanPositionId: number;
    date: Date;
    currentAPR: number;
    cappedAPR: number;
    interestAccrued: string;
    interestCapped: string;
    excessInterest: string;
    principalSnapshot: string;
  }): Promise<InterestHistory> {
    const client = await pool.connect();
    try {
      const result = await client.query(
        `INSERT INTO interest_history 
         (loan_position_id, date, current_apr, capped_apr, interest_accrued, 
          interest_capped, excess_interest, principal_snapshot)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (loan_position_id, date)
         DO UPDATE SET
           current_apr = EXCLUDED.current_apr,
           capped_apr = EXCLUDED.capped_apr,
           interest_accrued = EXCLUDED.interest_accrued,
           interest_capped = EXCLUDED.interest_capped,
           excess_interest = EXCLUDED.excess_interest,
           principal_snapshot = EXCLUDED.principal_snapshot
         RETURNING *`,
        [
          data.loanPositionId,
          data.date,
          data.currentAPR,
          data.cappedAPR,
          data.interestAccrued,
          data.interestCapped,
          data.excessInterest,
          data.principalSnapshot,
        ]
      );
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Get interest history for a loan position
   */
  static async findByLoanPosition(
    loanPositionId: number,
    limit: number = 30
  ): Promise<InterestHistory[]> {
    const result = await pool.query(
      `SELECT * FROM interest_history 
       WHERE loan_position_id = $1 
       ORDER BY date DESC 
       LIMIT $2`,
      [loanPositionId, limit]
    );
    return result.rows;
  }

  /**
   * Get interest history for a date range
   */
  static async findByDateRange(startDate: Date, endDate: Date): Promise<InterestHistory[]> {
    const result = await pool.query(
      `SELECT ih.*, lp.market_id, b.address as borrower_address
       FROM interest_history ih
       JOIN loan_positions lp ON ih.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       WHERE ih.date >= $1 AND ih.date <= $2
       ORDER BY ih.date DESC`,
      [startDate, endDate]
    );
    return result.rows;
  }

  /**
   * Get total excess interest for a date
   */
  static async getTotalExcessInterest(date: Date): Promise<number> {
    const result = await pool.query(
      `SELECT COALESCE(SUM(CAST(excess_interest AS DECIMAL)), 0) as total
       FROM interest_history
       WHERE date = $1`,
      [date]
    );
    return parseFloat(result.rows[0].total);
  }

  /**
   * Get excess interest by market for a date
   */
  static async getExcessInterestByMarket(date: Date): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
         lp.market_id,
         m.name as market_name,
         COUNT(DISTINCT lp.borrower_id) as borrower_count,
         SUM(CAST(ih.excess_interest AS DECIMAL)) as total_excess_interest
       FROM interest_history ih
       JOIN loan_positions lp ON ih.loan_position_id = lp.id
       JOIN markets m ON lp.market_id = m.id
       WHERE ih.date = $1
       GROUP BY lp.market_id, m.name
       ORDER BY total_excess_interest DESC`,
      [date]
    );
    return result.rows;
  }

  /**
   * Get positions with APR above cap
   */
  static async findPositionsAboveCap(date: Date): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
         ih.*,
         lp.market_id,
         b.address as borrower_address,
         m.name as market_name
       FROM interest_history ih
       JOIN loan_positions lp ON ih.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE ih.date = $1 AND ih.current_apr > ih.capped_apr
       ORDER BY ih.excess_interest DESC`,
      [date]
    );
    return result.rows;
  }
}

