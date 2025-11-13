import pool from '../database/pool';

export interface Alert {
  id: number;
  market_id: string | null;
  alert_type: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  is_resolved: boolean;
  created_at: Date;
  resolved_at: Date | null;
}

export interface AlertWithMarket extends Alert {
  market_name: string | null;
}

export class AlertModel {
  /**
   * Create a new alert
   */
  static async create(data: {
    marketId?: string;
    alertType: string;
    severity: 'info' | 'warning' | 'critical';
    message: string;
  }): Promise<Alert> {
    const result = await pool.query(
      `INSERT INTO alerts (market_id, alert_type, severity, message)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.marketId || null, data.alertType, data.severity, data.message]
    );
    return result.rows[0];
  }

  /**
   * Get all unresolved alerts
   */
  static async findUnresolved(): Promise<AlertWithMarket[]> {
    const result = await pool.query(
      `SELECT 
         a.*,
         m.name as market_name
       FROM alerts a
       LEFT JOIN markets m ON a.market_id = m.id
       WHERE a.is_resolved = false
       ORDER BY 
         CASE a.severity 
           WHEN 'critical' THEN 1
           WHEN 'warning' THEN 2
           WHEN 'info' THEN 3
         END,
         a.created_at DESC`
    );
    return result.rows;
  }

  /**
   * Get recent alerts
   */
  static async findRecent(limit: number = 50): Promise<AlertWithMarket[]> {
    const result = await pool.query(
      `SELECT 
         a.*,
         m.name as market_name
       FROM alerts a
       LEFT JOIN markets m ON a.market_id = m.id
       ORDER BY a.created_at DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  }

  /**
   * Resolve an alert
   */
  static async resolve(id: number): Promise<Alert> {
    const result = await pool.query(
      `UPDATE alerts 
       SET is_resolved = true, resolved_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    return result.rows[0];
  }

  /**
   * Get alerts by market
   */
  static async findByMarket(marketId: string, onlyUnresolved: boolean = false): Promise<Alert[]> {
    const query = onlyUnresolved
      ? 'SELECT * FROM alerts WHERE market_id = $1 AND is_resolved = false ORDER BY created_at DESC'
      : 'SELECT * FROM alerts WHERE market_id = $1 ORDER BY created_at DESC';
    
    const result = await pool.query(query, [marketId]);
    return result.rows;
  }

  /**
   * Count unresolved alerts by severity
   */
  static async countBySeverity(): Promise<{ severity: string; count: number }[]> {
    const result = await pool.query(
      `SELECT severity, COUNT(*) as count
       FROM alerts
       WHERE is_resolved = false
       GROUP BY severity`
    );
    return result.rows.map(row => ({
      severity: row.severity,
      count: parseInt(row.count, 10),
    }));
  }

  /**
   * Delete old resolved alerts
   */
  static async cleanupOld(daysOld: number = 30): Promise<number> {
    const result = await pool.query(
      `DELETE FROM alerts
       WHERE is_resolved = true 
       AND resolved_at < CURRENT_TIMESTAMP - INTERVAL '${daysOld} days'`
    );
    return result.rowCount || 0;
  }

  /**
   * Check if a similar unresolved alert already exists today
   */
  static async findExistingToday(data: {
    marketId?: string;
    alertType: string;
  }): Promise<Alert | null> {
    const result = await pool.query(
      `SELECT * FROM alerts
       WHERE alert_type = $1
       AND is_resolved = false
       AND created_at >= CURRENT_DATE
       AND ($2::text IS NULL AND market_id IS NULL OR market_id = $2)
       ORDER BY created_at DESC
       LIMIT 1`,
      [data.alertType, data.marketId || null]
    );
    return result.rows[0] || null;
  }

  /**
   * Create alert only if a similar one doesn't exist today
   */
  static async createIfNotExists(data: {
    marketId?: string;
    alertType: string;
    severity: 'info' | 'warning' | 'critical';
    message: string;
  }): Promise<Alert | null> {
    // Check if alert already exists
    const existing = await this.findExistingToday({
      marketId: data.marketId,
      alertType: data.alertType,
    });

    if (existing) {
      return null; // Alert already exists, don't create duplicate
    }

    return this.create(data);
  }
}

