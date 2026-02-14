import { Response } from 'express';
import { youdaoService } from '../services/youdao.js';
import { AuthRequest } from '../middlewares/auth.js';

export const translate = async (req: AuthRequest, res: Response) => {
  const { text } = req.body;

  console.log('[Translate] Received request:', text?.substring(0, 50));

  if (!text) {
    console.log('[Translate] Error: 缺少文本');
    return res.status(400).json({ error: '缺少文本' });
  }

  try {
    const translation = await youdaoService.translate(text);
    console.log('[Translate] Result:', translation);
    // 返回统一的 ApiResponse 格式
    res.json({ 
      data: { translation: translation[0] || '' },
      success: true 
    });
  } catch (error) {
    console.error('[Translate] Error:', error);
    res.status(500).json({ error: '翻译失败', success: false });
  }
};
