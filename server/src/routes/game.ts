import { Router } from 'express';
import { getGameWords, saveGameRecord, getGameRecords } from '../controllers/game.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/words', getGameWords);
router.post('/record', auth, saveGameRecord);
router.get('/records', auth, getGameRecords);

export default router;
