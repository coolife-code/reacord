import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { AuthRequest } from '../middlewares/auth.js';

const formatBook = (b: { id: number; userId: number; title: string; author: string | null; cover: string | null; content: string; progress: number; createdAt: Date }) => ({
  id: b.id,
  user_id: b.userId,
  title: b.title,
  author: b.author,
  cover: b.cover,
  content: b.content,
  progress: b.progress,
  created_at: b.createdAt,
});

export const getBooks = async (req: AuthRequest, res: Response) => {
  const books = await prisma.book.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(books.map(formatBook));
};

export const getBook = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  const book = await prisma.book.findFirst({
    where: { id: parseInt(id), userId: req.userId },
  });

  if (!book) {
    return res.status(404).json({ error: '书籍不存在' });
  }

  res.json(formatBook(book));
};

export const createBook = async (req: AuthRequest, res: Response) => {
  const { title, author, content, cover } = req.body;

  const book = await prisma.book.create({
    data: {
      userId: req.userId!,
      title,
      author,
      content: content || '',
      cover,
    },
  });

  res.json(formatBook(book));
};

export const updateProgress = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const { progress } = req.body;

  const book = await prisma.book.update({
    where: { id: parseInt(id) },
    data: { progress },
  });

  res.json(formatBook(book));
};

export const deleteBook = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  await prisma.book.delete({
    where: { id: parseInt(id) },
  });

  res.json({ success: true });
};
