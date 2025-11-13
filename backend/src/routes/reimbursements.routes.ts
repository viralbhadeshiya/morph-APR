import { Router } from 'express';
import {
  getReimbursements,
  getPendingReimbursements,
  getFailedReimbursements,
  getReimbursementStats,
} from '../controllers/reimbursements.controller';

const router = Router();

router.get('/', getReimbursements);
router.get('/pending', getPendingReimbursements);
router.get('/failed', getFailedReimbursements);
router.get('/stats', getReimbursementStats);

export default router;

