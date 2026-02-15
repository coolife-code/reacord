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

  // 如果记录不存在，或者缺少中文翻译/例句，则重新获取数据
  const needsUpdate = !record || !record.definitionCn || !record.exampleCn;

  if (!record) {
    // 新单词：创建记录
    const [dictData, translation] = await Promise.all([
      freeDictService.getWord(lowerWord),
      youdaoService.translate(lowerWord),
    ]);

    // 获取第一个例句并翻译
    let exampleEn = dictData.examples[0]?.sentence || null;
    let exampleCn = null;
    
    if (exampleEn) {
      const exampleTranslation = await youdaoService.translate(exampleEn);
      exampleCn = exampleTranslation[0] || null;
    }

    record = await prisma.word.create({
      data: {
        word: lowerWord,
        phonetic: dictData.phonetic,
        audioUrl: dictData.audioUrl,
        definitionCn: translation.join('；'), // 将翻译数组用分号连接成字符串
        exampleEn: exampleEn,
        exampleCn: exampleCn,
      },
    });
  } else if (needsUpdate) {
    // 已有记录但数据不完整：更新记录
    console.log(`[Word] Updating incomplete record for: ${lowerWord}`);
    
    const [dictData, translation] = await Promise.all([
      freeDictService.getWord(lowerWord),
      youdaoService.translate(lowerWord),
    ]);

    // 获取第一个例句并翻译
    let exampleEn = dictData.examples[0]?.sentence || record.exampleEn;
    let exampleCn = record.exampleCn;
    
    if (exampleEn && !exampleCn) {
      const exampleTranslation = await youdaoService.translate(exampleEn);
      exampleCn = exampleTranslation[0] || null;
    }

    record = await prisma.word.update({
      where: { id: record.id },
      data: {
        phonetic: dictData.phonetic || record.phonetic,
        audioUrl: dictData.audioUrl || record.audioUrl,
        definitionCn: translation.join('；') || record.definitionCn,
        exampleEn: exampleEn,
        exampleCn: exampleCn,
      },
    });
  }

  // 返回符合前端 Word 类型的格式
  const result = {
    id: record.id,
    word: record.word,
    phonetic: record.phonetic,
    audio_url: record.audioUrl,
    // definition 作为词性分类（这里用中文翻译作为简单处理）
    definition: record.definitionCn ? [{
      partOfSpeech: '',
      definitions: record.definitionCn.split('；')
    }] : [],
    // translation 作为中文翻译数组
    translation: record.definitionCn ? record.definitionCn.split('；') : [],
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
    list: list.map((uw: { id: number; userId: number; wordId: number; word: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null; exampleEn: string | null; exampleCn: string | null }; recognizeCount: number; status: number; addedAt: Date; lastReview: Date | null }) => ({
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

  const count = recognize_count ?? 0;

  await prisma.userWord.update({
    where: { id: parseInt(id) },
    data: {
      recognizeCount: count,
      lastReview: new Date(),
      status: count >= 3 ? 1 : 0,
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

  res.json(words.map((uw: { id: number; recognizeCount: number; word: { id: number; word: string; phonetic: string | null; audioUrl: string | null; definitionCn: string | null; exampleEn: string | null; exampleCn: string | null } }) => ({
    id: uw.id,
    recognize_count: uw.recognizeCount,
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
