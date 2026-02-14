import { Response } from 'express';
import { youdaoService } from '../services/youdao.js';
import { AuthRequest } from '../middlewares/auth.js';

export const translate = async (req: AuthRequest, res: Response) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: '缺少文本' });
  }

  const translation = await youdaoService.translate(text);
  res.json({ translation: translation[0] || '' });
};
