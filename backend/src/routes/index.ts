import { Router } from 'express';
import metricsRoutes from './metrics.routes';
import borrowersRoutes from './borrowers.routes';
import reimbursementsRoutes from './reimbursements.routes';
import alertsRoutes from './alerts.routes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
router.use('/metrics', metricsRoutes);
router.use('/borrowers', borrowersRoutes);
router.use('/reimbursements', reimbursementsRoutes);
router.use('/alerts', alertsRoutes);

export default router;

