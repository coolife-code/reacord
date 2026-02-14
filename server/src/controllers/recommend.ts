import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { bailianService } from '../services/bailian.js';
import { AuthRequest } from '../middlewares/auth.js';

export const getRecommendations = async (req: AuthRequest, res: Response) => {
  const dateStr = req.query.date as string;
  let date: Date;
  
  if (dateStr) {
    date = new Date(dateStr);
  } else {
    date = new Date();
  }
  
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const dateOnly = `${year}-${month}-${day}`;

  console.log('Getting recommendations for date:', dateOnly);

  let recommendations = await prisma.dailyRecommend.findMany({
    where: {
      date: new Date(dateOnly)
    },
  });

  console.log('Existing recommendations:', recommendations.length);

  if (recommendations.length === 0) {
    console.log('Generating new recommendations...');
    try {
      const generated = await bailianService.generateDailyRecommend();
      console.log('Generated recommendations:', generated.length);

      if (generated.length > 0) {
        await prisma.dailyRecommend.createMany({
          data: generated.map((r) => ({
            date: new Date(dateOnly),
            title: r.title,
            summary: r.summary,
            source: r.source,
            url: r.url,
          })),
        });
        recommendations = await prisma.dailyRecommend.findMany({
          where: {
            date: new Date(dateOnly)
          },
        });
        console.log('Saved recommendations:', recommendations.length);
      }
    } catch (error) {
      console.error('Failed to generate recommendations:', error);
    }
  }

  res.json(recommendations.map((r) => ({
    id: r.id,
    date: r.date,
    title: r.title,
    summary: r.summary,
    source: r.source,
    url: r.url,
    created_at: r.createdAt,
  })));
};
