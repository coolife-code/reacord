import { Router } from 'express';
import { translate } from '../controllers/translate.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.post('/', auth, translate);

export default router;
