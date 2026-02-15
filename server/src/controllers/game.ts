import { Response } from 'express';
import { prisma } from '../utils/db.js';
import { AuthRequest } from '../middlewares/auth.js';

function parseDefinition(definitionCn: string | null): string[] {
  if (!definitionCn) return [];
  try {
    const parsed = JSON.parse(definitionCn);
    if (Array.isArray(parsed)) {
      return parsed.map((d: any) => {
        if (typeof d === 'string') return d;
        if (d.definitions) return d.definitions.join('; ');
        return String(d);
      });
    }
    return [String(parsed)];
  } catch {
    return [definitionCn];
  }
}

export const getGameWords = async (req: AuthRequest, res: Response) => {
  const type = req.query.type as string;
  const count = req.query.count as string;
  const limit = parseInt(count) || 8;

  let words;

  if (type === 'vocabulary') {
    const userWords = await prisma.userWord.findMany({
      where: { userId: req.userId },
      include: { word: true },
      take: limit,
      orderBy: { addedAt: 'desc' },
    });
    words = userWords.map((uw: { word: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null } }) => ({
      id: uw.word.id,
      word: uw.word.word,
      phonetic: uw.word.phonetic,
      audio_url: uw.word.audioUrl,
      definition: parseDefinition(uw.word.definitionCn),
      examples: [],
    }));
  } else if (type === 'cet4' || type === 'cet6') {
    const cetWords = await prisma.cETWord.findMany({
      where: { level: type },
      take: limit,
    });
    words = cetWords.map((w: { id: number; word: string; phonetic: string | null; meaning: string }) => ({
      id: w.id,
      word: w.word,
      phonetic: w.phonetic,
      audio_url: null,
      definition: [w.meaning],
      examples: [],
    }));
  } else {
    const allWords = await prisma.word.findMany({ take: limit });
    words = allWords.map((w: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null; exampleEn: string | null; exampleCn: string | null }) => ({
      id: w.id,
      word: w.word,
      phonetic: w.phonetic,
      audio_url: w.audioUrl,
      definition: parseDefinition(w.definitionCn),
      examples: w.exampleEn ? [{ en: w.exampleEn, cn: w.exampleCn || '' }] : [],
    }));
  }

  res.json(words);
};

export const saveGameRecord = async (req: AuthRequest, res: Response) => {
  const { type, score } = req.body;

  const record = await prisma.gameRecord.create({
    data: {
      userId: req.userId!,
      type,
      score,
    },
  });

  res.json({
    id: record.id,
    user_id: record.userId,
    type: record.type,
    score: record.score,
    created_at: record.createdAt,
  });
};

export const getGameRecords = async (req: AuthRequest, res: Response) => {
  const records = await prisma.gameRecord.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });

  res.json(records.map((r: { id: number; userId: number; type: string; score: number; createdAt: Date }) => ({
    id: r.id,
    user_id: r.userId,
    type: r.type,
    score: r.score,
    created_at: r.createdAt,
  })));
};
