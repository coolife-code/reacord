import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { crawlerService } from '../services/crawler.js';
import { AuthRequest } from '../middlewares/auth.js';

export const getArticles = async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const keyword = req.query.keyword as string;

  const where = {
    userId: req.userId,
    ...(keyword && { title: { contains: keyword } }),
  };

  const [list, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip: (page - 1) * 20,
      take: 20,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.article.count({ where }),
  ]);

  res.json({
    list: list.map((a) => ({
      id: a.id,
      user_id: a.userId,
      title: a.title,
      source: a.source,
      content: a.content,
      url: a.url,
      created_at: a.createdAt,
    })),
    total,
  });
};

export const getArticle = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  const article = await prisma.article.findFirst({
    where: { id: parseInt(id), userId: req.userId },
  });

  if (!article) {
    return res.status(404).json({ error: '文章不存在' });
  }

  res.json({
    id: article.id,
    user_id: article.userId,
    title: article.title,
    source: article.source,
    content: article.content,
    url: article.url,
    created_at: article.createdAt,
  });
};

export const createArticle = async (req: AuthRequest, res: Response) => {
  const { url, title } = req.body;

  if (!url) {
    return res.status(400).json({ error: '缺少URL参数' });
  }

  try {
    console.log('Importing article from:', url);
    const crawled = await crawlerService.importArticle(url);
    console.log('Crawled article:', { title: crawled.title, contentLength: crawled.content.length });

    const article = await prisma.article.create({
      data: {
        userId: req.userId!,
        title: title || crawled.title,
        source: crawled.source,
        content: crawled.content,
        url,
      },
    });

    res.json({
      id: article.id,
      user_id: article.userId,
      title: article.title,
      source: article.source,
      content: article.content,
      url: article.url,
      created_at: article.createdAt,
    });
  } catch (error) {
    console.error('Import article error:', error);
    res.status(400).json({ error: '导入失败', detail: error instanceof Error ? error.message : '未知错误' });
  }
};

export const deleteArticle = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  await prisma.article.delete({
    where: { id: parseInt(id) },
  });

  res.json({ success: true });
};
