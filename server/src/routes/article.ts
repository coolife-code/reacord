import { Router } from 'express';
import { getArticles, getArticle, createArticle, deleteArticle } from '../controllers/article.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/', auth, getArticles);
router.get('/:id', auth, getArticle);
router.post('/', auth, createArticle);
router.delete('/:id', auth, deleteArticle);

export default router;
