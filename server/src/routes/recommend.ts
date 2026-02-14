import { Router } from 'express';
import { getRecommendations } from '../controllers/recommend.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/', auth, getRecommendations);

export default router;
