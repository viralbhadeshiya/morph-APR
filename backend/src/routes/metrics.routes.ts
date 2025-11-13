import { Router } from 'express';
import {
  getOverviewMetrics,
  getMarketMetrics,
  getReimbursementHistory,
  getAPRTrends,
} from '../controllers/metrics.controller';

const router = Router();

router.get('/overview', getOverviewMetrics);
router.get('/markets', getMarketMetrics);
router.get('/reimbursement-history', getReimbursementHistory);
router.get('/apr-trends', getAPRTrends);

export default router;

