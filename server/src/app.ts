import express from 'express';
import cors from 'cors';
import { env } from './utils/config.js';
import { prisma } from './utils/db.js';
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
import wordMemoryRoutes from './routes/wordMemory.js';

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
app.use('/api/word-memories', wordMemoryRoutes);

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

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Server running on port ${env.port}`);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;
