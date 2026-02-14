import crypto from 'crypto';
import { env } from '../utils/config.js';

interface YoudaoResponse {
  translation: string[];
  basic?: {
    explains: string[];
  };
}

export class YoudaoService {
  private appKey = env.youdao.appKey;
  private appSecret = env.youdao.appSecret;

  async translate(text: string): Promise<string[]> {
    const salt = Date.now().toString();
    const curtime = Math.floor(Date.now() / 1000).toString();
    const input = text.length > 20
      ? text.substring(0, 10) + text.length + text.substring(text.length - 10)
      : text;

    const sign = crypto
      .createHash('sha256')
      .update(this.appKey + input + salt + curtime + this.appSecret)
      .digest('hex');

    const params = new URLSearchParams({
      q: text,
      from: 'en',
      to: 'zh-CHS',
      appKey: this.appKey,
      salt,
      curtime,
      sign,
      signType: 'v3',
    });

    const response = await fetch('https://openapi.youdao.com/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = (await response.json()) as YoudaoResponse;
    
    if (data.basic?.explains) {
      return data.basic.explains;
    }
    return data.translation || [];
  }
}

export const youdaoService = new YoudaoService();
