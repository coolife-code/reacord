import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { crawlerService } from '../services/crawler.js';
import { AuthRequest } from '../middlewares/auth.js';

export const getArticles = async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const keyword = req.query.keyword as string;

  const where = {
    userId: req.userId,
    ...(keyword && { article: { title: { contains: keyword } } }),
  };

  const [list, total] = await Promise.all([
    prisma.userArticle.findMany({
      where,
      include: { article: true },
      skip: (page - 1) * 20,
      take: 20,
      orderBy: { addedAt: 'desc' },
    }),
    prisma.userArticle.count({ where }),
  ]);

  res.json({
    list: list.map((ua) => ({
      id: ua.article.id,
      user_article_id: ua.id,
      title: ua.article.title,
      source: ua.article.source,
      content: ua.article.content,
      url: ua.article.url,
      summary: ua.article.summary,
      cover_image: ua.article.coverImage,
      added_at: ua.addedAt,
    })),
    total,
  });
};

export const getArticle = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  const article = await prisma.article.findUnique({
    where: { id: parseInt(id) },
  });

  if (!article) {
    return res.status(404).json({ error: '文章不存在' });
  }

  const userArticle = await prisma.userArticle.findUnique({
    where: {
      userId_articleId: { userId: req.userId!, articleId: article.id },
    },
  });

  res.json({
    id: article.id,
    title: article.title,
    source: article.source,
    content: article.content,
    url: article.url,
    summary: article.summary,
    cover_image: article.coverImage,
    added_at: userArticle?.addedAt || null,
    in_library: !!userArticle,
  });
};

export const getRecommendArticles = async (req: AuthRequest, res: Response) => {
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
  const dateOnly = new Date(`${year}-${month}-${day}`);

  const articles = await prisma.article.findMany({
    where: { recommendDate: dateOnly },
    orderBy: { createdAt: 'asc' },
  });

  res.json(articles.map((a) => ({
    id: a.id,
    title: a.title,
    source: a.source,
    summary: a.summary,
    url: a.url,
    cover_image: a.coverImage,
    created_at: a.createdAt,
    published_at: a.createdAt.toISOString().split('T')[0],
  })));
};

export const getArticleDates = async (req: AuthRequest, res: Response) => {
  const articles = await prisma.article.findMany({
    where: {
      recommendDate: { not: null },
    },
    select: {
      recommendDate: true,
    },
    distinct: ['recommendDate'],
  });

  const dates = articles
    .filter(a => a.recommendDate)
    .map(a => {
      const d = a.recommendDate!;
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    });

  res.json([...new Set(dates)]);
};

export const addToLibrary = async (req: AuthRequest, res: Response) => {
  const { articleId } = req.body;

  if (!articleId) {
    return res.status(400).json({ error: '缺少文章ID' });
  }

  if (!req.userId) {
    return res.status(401).json({ error: '未登录' });
  }

  const existing = await prisma.userArticle.findUnique({
    where: {
      userId_articleId: { userId: req.userId, articleId },
    },
  });

  if (existing) {
    return res.json({ success: true, message: '文章已在文库中' });
  }

  await prisma.userArticle.create({
    data: { userId: req.userId, articleId },
  });

  res.json({ success: true });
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

    let article = await prisma.article.findFirst({
      where: { url },
    });

    if (!article) {
      article = await prisma.article.create({
        data: {
          title: title || crawled.title,
          source: crawled.source,
          content: crawled.content,
          url,
          coverImage: crawled.coverImage,
        },
      });
    }

    const existing = await prisma.userArticle.findUnique({
      where: {
        userId_articleId: { userId: req.userId!, articleId: article.id },
      },
    });

    if (!existing) {
      await prisma.userArticle.create({
        data: { userId: req.userId!, articleId: article.id },
      });
    }

    res.json({
      id: article.id,
      title: article.title,
      source: article.source,
      content: article.content,
      url: article.url,
      summary: article.summary,
    });
  } catch (error) {
    console.error('Import article error:', error);
    res.status(400).json({ error: '导入失败', detail: error instanceof Error ? error.message : '未知错误' });
  }
};

export const deleteArticle = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  await prisma.userArticle.deleteMany({
    where: { articleId: parseInt(id), userId: req.userId },
  });

  res.json({ success: true });
};
