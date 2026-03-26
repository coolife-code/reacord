import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.js';
import { wordMemoryService } from '../services/wordMemory.js';

export const getWordMemory = async (req: AuthRequest, res: Response) => {
  const word = req.params.word as string;
  if (!word || !word.trim()) {
    return res.status(400).json({ error: 'word不能为空', message: 'word不能为空' });
  }

  try {
    const card = await wordMemoryService.getWordMemory(word);
    if (!card) {
      return res.status(404).json({ error: '未找到助记卡', message: '未找到助记卡' });
    }
    res.json({ success: true, data: card });
  } catch (error) {
    res.status(500).json({
      error: '获取助记卡失败',
      message: error instanceof Error ? error.message : '未知错误',
    });
  }
};

export const generateWordMemory = async (req: AuthRequest, res: Response) => {
  const { word, forceRegenerate } = req.body as { word?: string; forceRegenerate?: boolean };
  if (!word || typeof word !== 'string' || !word.trim()) {
    return res.status(400).json({ error: 'word不能为空', message: 'word不能为空' });
  }

  try {
    const card = await wordMemoryService.generateWordMemory(req.userId!, word, Boolean(forceRegenerate));
    res.json({ success: true, data: card });
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误';
    if (message.includes('仅阅读导师可生成助记卡')) {
      return res.status(403).json({ error: message, message });
    }
    res.status(500).json({
      error: '生成助记卡失败',
      message,
    });
  }
};
