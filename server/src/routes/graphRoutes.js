import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getGraph } from '../controllers/graphController.js';

const router = Router();

router.get('/', requireAuth, getGraph);

export default router;
