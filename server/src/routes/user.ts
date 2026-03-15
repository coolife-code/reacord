import { Router } from 'express';
import { prisma } from '../utils/db.js';
import { auth, AuthRequest } from '../middlewares/auth.js';

const router = Router();

// 获取用户统计数据
router.get('/stats', auth, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    // 并行获取各项统计数据
    const [
      articleCount,
      wordCount,
      bookCount,
    ] = await Promise.all([
      // 统计用户保存的文章数量
      prisma.userArticle.count({
        where: { userId },
      }),
      // 统计用户保存的单词数量
      prisma.userWord.count({
        where: { userId },
      }),
      // 统计用户导入的书籍数量
      prisma.book.count({
        where: { userId },
      }),
    ]);

    res.json({
      article_count: articleCount,
      word_count: wordCount,
      book_count: bookCount,
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Failed to get user stats' });
  }
});

export default router;
