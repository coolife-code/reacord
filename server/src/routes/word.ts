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

// 注意：具体路由要放在参数路由之前
router.get('/review', auth, getReviewWords);
router.get('/:word', getWord);
router.post('/', auth, addUserWord);
router.get('/', auth, getUserWords);
router.put('/:id', auth, updateUserWord);
router.delete('/:id', auth, removeUserWord);

export default router;
