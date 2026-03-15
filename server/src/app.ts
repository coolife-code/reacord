import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import { env } from './utils/config.js';
import { prisma } from './utils/db.js';
import { bailianService } from './services/bailian.js';
import { errorHandler } from './middlewares/errorHandler.js';

import authRoutes from './routes/auth.js';
import wordRoutes from './routes/word.js';
import articleRoutes from './routes/article.js';
import translateRoutes from './routes/translate.js';
import bookRoutes from './routes/book.js';
import gameRoutes from './routes/game.js';
import userWordRoutes from './routes/userWord.js';
import recommendationRoutes from './routes/recommendation.js';
import userRoutes from './routes/user.js';
import inviteCodeRoutes from './routes/inviteCode.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/words', wordRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/user-words', userWordRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/user', userRoutes);
app.use('/api/invite-codes', inviteCodeRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/image-proxy', async (req, res) => {
  const url = req.query.url as string;
  
  if (!url) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch image' });
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = await response.arrayBuffer();

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(Buffer.from(buffer));
  } catch (error) {
    res.status(500).json({ error: 'Failed to proxy image' });
  }
});

app.use(errorHandler);

// 检查当天是否有推荐内容
async function checkAndGenerateDailyRecommend() {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    const todayDate = new Date(todayStr);

    console.log('Checking daily recommendations for:', todayStr);

    const todayArticles = await prisma.article.findMany({
      where: { recommendDate: todayDate },
    });

    console.log(`Found ${todayArticles.length} recommendations for today`);

    if (todayArticles.length === 0) {
      console.log('No recommendations found for today, generating...');
      const articleIds = await bailianService.generateDailyRecommend();
      console.log(`Generated ${articleIds.length} recommendations`);
    } else {
      console.log('Today\'s recommendations already exist, skipping generation');
    }
  } catch (error) {
    console.error('Failed to check/generate daily recommendations:', error);
  }
}

// 每天早8点生成推荐
cron.schedule('0 8 * * *', async () => {
  console.log('Generating daily recommendations...');
  await bailianService.generateDailyRecommend();
});

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Server running on port ${env.port}`);
  
  // 服务器启动后异步检查当天推荐（不阻塞启动）
  setTimeout(() => {
    checkAndGenerateDailyRecommend().catch(err => {
      console.error('Daily recommendation check failed:', err);
    });
  }, 5000);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;
