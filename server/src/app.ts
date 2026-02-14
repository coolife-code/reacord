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
import recommendRoutes from './routes/recommend.js';
import bookRoutes from './routes/book.js';
import gameRoutes from './routes/game.js';
import userWordRoutes from './routes/userWord.js';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/words', wordRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/translate', translateRoutes);
app.use('/api/recommendations', recommendRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/user-words', userWordRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(errorHandler);

cron.schedule('0 8 * * *', async () => {
  console.log('Generating daily recommendations...');
  const recommendations = await bailianService.generateDailyRecommend();
  
  if (recommendations.length > 0) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    await prisma.dailyRecommend.createMany({
      data: recommendations.map((r) => ({
        date: today,
        title: r.title,
        summary: r.summary,
        source: r.source,
        url: r.url,
      })),
      skipDuplicates: true,
    });
  }
});

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Server running on port ${env.port}`);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;
