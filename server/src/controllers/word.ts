import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { cache } from '../utils/redis.js';
import { freeDictService } from '../services/freeDict.js';
import { youdaoService } from '../services/youdao.js';
import { AuthRequest } from '../middlewares/auth.js';

export const getWord = async (req: AuthRequest, res: Response) => {
  const word = req.params.word as string;
  const lowerWord = word.toLowerCase();

  const cached = await cache.get(`word:${lowerWord}`);
  if (cached) {
    return res.json(cached);
  }

  let record = await prisma.word.findUnique({ where: { word: lowerWord } });

  if (!record) {
    const [dictData, translation] = await Promise.all([
      freeDictService.getWord(lowerWord),
      youdaoService.translate(lowerWord),
    ]);

    record = await prisma.word.create({
      data: {
        word: lowerWord,
        phonetic: dictData.phonetic,
        audioUrl: dictData.audioUrl,
        definitionCn: JSON.stringify(translation),
        exampleEn: dictData.examples[0]?.sentence,
      },
    });
  }

  const result = {
    id: record.id,
    word: record.word,
    phonetic: record.phonetic,
    audio_url: record.audioUrl,
    definition: JSON.parse(record.definitionCn || '[]'),
    examples: record.exampleEn ? [{ en: record.exampleEn, cn: record.exampleCn }] : [],
  };

  await cache.set(`word:${lowerWord}`, result, 86400);
  res.json(result);
};

export const addUserWord = async (req: AuthRequest, res: Response) => {
  const { word_id } = req.body;

  const existing = await prisma.userWord.findUnique({
    where: { userId_wordId: { userId: req.userId!, wordId: word_id } },
  });

  if (existing) {
    return res.json({ success: true, message: '单词已在单词本中' });
  }

  await prisma.userWord.create({
    data: { userId: req.userId!, wordId: word_id },
  });

  res.json({ success: true });
};

export const getUserWords = async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const size = parseInt(req.query.size as string) || 20;

  const [list, total] = await Promise.all([
    prisma.userWord.findMany({
      where: { userId: req.userId },
      include: { word: true },
      skip: (page - 1) * size,
      take: size,
      orderBy: { addedAt: 'desc' },
    }),
    prisma.userWord.count({ where: { userId: req.userId } }),
  ]);

  res.json({
    list: list.map((uw: { id: number; userId: number; wordId: number; word: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null }; recognizeCount: number; status: number; addedAt: Date; lastReview: Date | null }) => ({
      id: uw.id,
      user_id: uw.userId,
      word_id: uw.wordId,
      word: uw.word.word,
      phonetic: uw.word.phonetic,
      definition_cn: uw.word.definitionCn,
      recognize_count: uw.recognizeCount,
      status: uw.status,
      added_at: uw.addedAt,
      last_review: uw.lastReview,
    })),
    total,
  });
};

export const updateUserWord = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const { recognize_count } = req.body;

  await prisma.userWord.update({
    where: { id: parseInt(id) },
    data: {
      recognizeCount: recognize_count,
      lastReview: new Date(),
      status: recognize_count >= 3 ? 1 : 0,
    },
  });

  res.json({ success: true });
};

export const getReviewWords = async (req: AuthRequest, res: Response) => {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const words = await prisma.userWord.findMany({
    where: {
      userId: req.userId,
      status: 0,
      OR: [{ lastReview: null }, { lastReview: { lt: oneDayAgo } }],
    },
    include: { word: true },
    take: 20,
  });

  res.json(words.map((uw: { word: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null; exampleEn: string | null; exampleCn: string | null } }) => ({
    id: uw.word.id,
    word: uw.word.word,
    phonetic: uw.word.phonetic,
    definition: uw.word.definitionCn,
    examples: uw.word.exampleEn ? [{ en: uw.word.exampleEn, cn: uw.word.exampleCn || '' }] : [],
  })));
};

export const removeUserWord = async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  await prisma.userWord.delete({
    where: { id: parseInt(id) },
  });

  res.json({ success: true });
};
