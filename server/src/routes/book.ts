import { Router } from 'express';
import {
  getBooks,
  getBook,
  createBook,
  updateProgress,
  deleteBook,
} from '../controllers/book.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/', auth, getBooks);
router.get('/:id', auth, getBook);
router.post('/', auth, createBook);
router.put('/:id/progress', auth, updateProgress);
router.delete('/:id', auth, deleteBook);

export default router;
