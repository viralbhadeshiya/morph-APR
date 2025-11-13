import pool from '../database/pool';

export interface Reimbursement {
  id: number;
  loan_position_id: number;
  interest_history_id: number;
  amount: string;
  amount_usd: string | null;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  transaction_hash: string | null;
  error_message: string | null;
  created_at: Date;
  processed_at: Date | null;
}

export interface ReimbursementWithDetails extends Reimbursement {
  borrower_address: string;
  market_id: string;
  market_name: string;
}

export class ReimbursementModel {
  /**
   * Create a new reimbursement entry
   */
  static async create(data: {
    loanPositionId: number;
    interestHistoryId: number;
    amount: string;
    amountUSD: string | null;
  }): Promise<Reimbursement> {
    const result = await pool.query(
      `INSERT INTO reimbursements 
       (loan_position_id, interest_history_id, amount, amount_usd, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING *`,
      [data.loanPositionId, data.interestHistoryId, data.amount, data.amountUSD]
    );
    return result.rows[0];
  }

  /**
   * Update reimbursement status
   */
  static async updateStatus(
    id: number,
    status: 'processing' | 'completed' | 'failed',
    transactionHash?: string,
    errorMessage?: string
  ): Promise<Reimbursement> {
    const result = await pool.query(
      `UPDATE reimbursements 
       SET status = $1::text, 
           transaction_hash = COALESCE($2::text, transaction_hash),
           error_message = COALESCE($3::text, error_message),
           processed_at = CASE WHEN $1::text IN ('completed', 'failed') THEN CURRENT_TIMESTAMP ELSE processed_at END
       WHERE id = $4
       RETURNING *`,
      [status, transactionHash || null, errorMessage || null, id]
    );
    return result.rows[0];
  }

  /**
   * Get pending reimbursements
   */
  static async findPending(): Promise<ReimbursementWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         r.*,
         b.address as borrower_address,
         lp.market_id,
         m.name as market_name
       FROM reimbursements r
       JOIN loan_positions lp ON r.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE r.status = 'pending'
       ORDER BY r.created_at ASC`
    );
    return result.rows;
  }

  /**
   * Get reimbursements by date range
   */
  static async findByDateRange(
    startDate: Date,
    endDate: Date
  ): Promise<ReimbursementWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         r.*,
         b.address as borrower_address,
         lp.market_id,
         m.name as market_name
       FROM reimbursements r
       JOIN loan_positions lp ON r.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE r.created_at >= $1 AND r.created_at <= $2
       ORDER BY r.created_at DESC`,
      [startDate, endDate]
    );
    return result.rows;
  }

  /**
   * Get total reimbursement amount for a date
   */
  static async getTotalReimbursement(date: Date): Promise<{ total: number; totalUSD: number }> {
    const result = await pool.query(
      `SELECT 
         COALESCE(SUM(CAST(amount AS DECIMAL)), 0) as total,
         COALESCE(SUM(CAST(amount_usd AS DECIMAL)), 0) as total_usd
       FROM reimbursements
       WHERE DATE(created_at) = $1 AND status = 'completed'`,
      [date]
    );
    return {
      total: parseFloat(result.rows[0].total),
      totalUSD: parseFloat(result.rows[0].total_usd),
    };
  }

  /**
   * Get reimbursement statistics by market
   */
  static async getStatsByMarket(startDate: Date, endDate: Date): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
         lp.market_id,
         m.name as market_name,
         COUNT(*) as reimbursement_count,
         SUM(CAST(r.amount AS DECIMAL)) as total_amount,
         SUM(CAST(r.amount_usd AS DECIMAL)) as total_amount_usd
       FROM reimbursements r
       JOIN loan_positions lp ON r.loan_position_id = lp.id
       JOIN markets m ON lp.market_id = m.id
       WHERE r.created_at >= $1 AND r.created_at <= $2 AND r.status = 'completed'
       GROUP BY lp.market_id, m.name
       ORDER BY total_amount_usd DESC`,
      [startDate, endDate]
    );
    return result.rows;
  }

  /**
   * Get recent reimbursements
   */
  static async findRecent(limit: number = 50): Promise<ReimbursementWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         r.*,
         b.address as borrower_address,
         lp.market_id,
         m.name as market_name
       FROM reimbursements r
       JOIN loan_positions lp ON r.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       ORDER BY r.created_at DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }

  /**
   * Get failed reimbursements
   */
  static async findFailed(): Promise<ReimbursementWithDetails[]> {
    const result = await pool.query(
      `SELECT 
         r.*,
         b.address as borrower_address,
         lp.market_id,
         m.name as market_name
       FROM reimbursements r
       JOIN loan_positions lp ON r.loan_position_id = lp.id
       JOIN borrowers b ON lp.borrower_id = b.id
       JOIN markets m ON lp.market_id = m.id
       WHERE r.status = 'failed'
       ORDER BY r.created_at DESC`
    );
    return result.rows;
  }
}

