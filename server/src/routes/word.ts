import { Router } from 'express';
import {
  getWord,
  addUserWord,
  getUserWords,
  updateUserWord,
  getReviewWords,
  removeUserWord,
} from '../controllers/word.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/:word', getWord);
router.post('/', auth, addUserWord);
router.get('/', auth, getUserWords);
router.put('/:id', auth, updateUserWord);
router.get('/review', auth, getReviewWords);
router.delete('/:id', auth, removeUserWord);

export default router;
