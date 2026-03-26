import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { generateWordMemory, getWordMemory } from '../controllers/wordMemory.js';

const router = Router();

router.get('/:word', auth, getWordMemory);
router.post('/generate', auth, generateWordMemory);

export default router;
