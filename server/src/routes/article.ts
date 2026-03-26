import { Router } from 'express';
import { getArticles, getArticle, createArticle, deleteArticle, getRecommendArticles, getArticleDates, addToLibrary } from '../controllers/article.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.get('/', auth, getArticles);
router.get('/recommend', auth, getRecommendArticles);
router.get('/dates', auth, getArticleDates);
router.get('/:id', auth, getArticle);
router.post('/', auth, createArticle);
router.post('/add-to-library', auth, addToLibrary);
router.delete('/:id', auth, deleteArticle);

export default router;
