import express from 'express';
import { recordSettlement, deleteSettlement } from '../controllers/settlementController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', recordSettlement);
router.delete('/:id', deleteSettlement);

export default router;
