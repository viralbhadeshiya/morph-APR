import { Request, Response } from 'express';
import { AlertModel } from '../models/alert.model';
import logger from '../utils/logger';

/**
 * Get all unresolved alerts
 */
export async function getUnresolvedAlerts(req: Request, res: Response): Promise<void> {
  try {
    const alerts = await AlertModel.findUnresolved();

    const formattedAlerts = alerts.map(alert => ({
      id: alert.id,
      marketId: alert.market_id,
      marketName: alert.market_name,
      alertType: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      createdAt: alert.created_at,
    }));

    res.json({
      success: true,
      data: formattedAlerts,
      count: formattedAlerts.length,
    });
  } catch (error) {
    logger.error('Error fetching unresolved alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch unresolved alerts',
    });
  }
}

/**
 * Get recent alerts
 */
export async function getRecentAlerts(req: Request, res: Response): Promise<void> {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const alerts = await AlertModel.findRecent(limit);

    const formattedAlerts = alerts.map(alert => ({
      id: alert.id,
      marketId: alert.market_id,
      marketName: alert.market_name,
      alertType: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      isResolved: alert.is_resolved,
      createdAt: alert.created_at,
      resolvedAt: alert.resolved_at,
    }));

    res.json({
      success: true,
      data: formattedAlerts,
      count: formattedAlerts.length,
    });
  } catch (error) {
    logger.error('Error fetching recent alerts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent alerts',
    });
  }
}

/**
 * Resolve an alert
 */
export async function resolveAlert(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const alertId = parseInt(id);

    const alert = await AlertModel.resolve(alertId);

    res.json({
      success: true,
      data: {
        id: alert.id,
        isResolved: alert.is_resolved,
        resolvedAt: alert.resolved_at,
      },
    });
  } catch (error) {
    logger.error('Error resolving alert:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to resolve alert',
    });
  }
}

/**
 * Get alerts by market
 */
export async function getAlertsByMarket(req: Request, res: Response): Promise<void> {
  try {
    const { marketId } = req.params;
    const onlyUnresolved = req.query.unresolved === 'true';

    const alerts = await AlertModel.findByMarket(marketId, onlyUnresolved);

    const formattedAlerts = alerts.map(alert => ({
      id: alert.id,
      alertType: alert.alert_type,
      severity: alert.severity,
      message: alert.message,
      isResolved: alert.is_resolved,
      createdAt: alert.created_at,
      resolvedAt: alert.resolved_at,
    }));

    res.json({
      success: true,
      data: formattedAlerts,
      count: formattedAlerts.length,
    });
  } catch (error) {
    logger.error('Error fetching alerts by market:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alerts by market',
    });
  }
}

/**
 * Get alert count by severity
 */
export async function getAlertCountBySeverity(req: Request, res: Response): Promise<void> {
  try {
    const counts = await AlertModel.countBySeverity();

    res.json({
      success: true,
      data: {
        critical: counts.find(c => c.severity === 'critical')?.count || 0,
        warning: counts.find(c => c.severity === 'warning')?.count || 0,
        info: counts.find(c => c.severity === 'info')?.count || 0,
      },
    });
  } catch (error) {
    logger.error('Error fetching alert counts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch alert counts',
    });
  }
}

