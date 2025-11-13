import pool from '../database/pool';
import logger from '../utils/logger';

export interface Borrower {
  id: number;
  address: string;
  created_at: Date;
  updated_at: Date;
}

export class BorrowerModel {
  /**
   * Find or create a borrower by address
   */
  static async findOrCreate(address: string): Promise<Borrower> {
    const client = await pool.connect();
    try {
      // Try to find existing borrower
      let result = await client.query(
        'SELECT * FROM borrowers WHERE address = $1',
        [address.toLowerCase()]
      );

      if (result.rows.length > 0) {
        return result.rows[0];
      }

      // Create new borrower
      result = await client.query(
        'INSERT INTO borrowers (address) VALUES ($1) RETURNING *',
        [address.toLowerCase()]
      );

      logger.info(`Created new borrower: ${address}`);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  /**
   * Get all borrowers
   */
  static async findAll(): Promise<Borrower[]> {
    const result = await pool.query('SELECT * FROM borrowers ORDER BY created_at DESC');
    return result.rows;
  }

  /**
   * Get borrower by ID
   */
  static async findById(id: number): Promise<Borrower | null> {
    const result = await pool.query('SELECT * FROM borrowers WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  /**
   * Get borrower by address
   */
  static async findByAddress(address: string): Promise<Borrower | null> {
    const result = await pool.query(
      'SELECT * FROM borrowers WHERE address = $1',
      [address.toLowerCase()]
    );
    return result.rows[0] || null;
  }
}

