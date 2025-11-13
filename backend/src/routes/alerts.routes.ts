import { Router } from 'express';
import {
  getUnresolvedAlerts,
  getRecentAlerts,
  resolveAlert,
  getAlertsByMarket,
  getAlertCountBySeverity,
} from '../controllers/alerts.controller';

const router = Router();

router.get('/unresolved', getUnresolvedAlerts);
router.get('/recent', getRecentAlerts);
router.get('/counts', getAlertCountBySeverity);
router.post('/:id/resolve', resolveAlert);
router.get('/market/:marketId', getAlertsByMarket);

export default router;

