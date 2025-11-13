import { Router } from 'express';
import {
  getAllBorrowers,
  getBorrowerDetails,
  getBorrowersByMarket,
} from '../controllers/borrowers.controller';

const router = Router();

router.get('/', getAllBorrowers);
router.get('/:address', getBorrowerDetails);
router.get('/market/:marketId', getBorrowersByMarket);

export default router;

