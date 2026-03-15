import { Router } from 'express';
import { auth } from '../middlewares/auth.js';
import { recommendationService } from '../services/recommendation.js';

const router = Router();

// POST /api/recommendations/search - 搜索文章并创建推荐
router.post('/search', auth, async (req, res) => {
  const { query } = req.body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({ error: '请输入搜索关键词' });
  }

  try {
    console.log(`User searching articles with query: ${query}`);
    const articles = await recommendationService.createRecommendationsFromSearch(query.trim());

    res.json({
      success: true,
      articles: articles.map((a) => ({
        id: a.id,
        title: a.title,
        source: a.source,
        summary: a.summary,
        url: a.url,
        cover_image: a.coverImage,
      })),
      count: articles.length,
    });
  } catch (error) {
    console.error('Search recommendations error:', error);
    res.status(500).json({
      error: '搜索失败',
      message: error instanceof Error ? error.message : '未知错误',
    });
  }
});

export default router;
