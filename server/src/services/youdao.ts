import crypto from 'crypto';
import { env } from '../utils/config.js';

interface YoudaoResponse {
  translation?: string[];
  basic?: {
    explains?: string[];
  };
  errorCode?: string;
  errorMsg?: string;
}

export class YoudaoService {
  private appKey = env.youdao.appKey;
  private appSecret = env.youdao.appSecret;

  async translate(text: string): Promise<string[]> {
    if (!this.appKey || !this.appSecret) {
      console.error('[Youdao] 错误: 未配置 AppKey 或 AppSecret');
      return [];
    }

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
      sign,
      signType: 'v3',
      curtime,
    });

    try {
      const response = await fetch('https://openapi.youdao.com/api', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
        signal: AbortSignal.timeout(15000),
      });

      const data = (await response.json()) as YoudaoResponse;
      if (data.errorCode && data.errorCode !== '0') {
        console.error('[Youdao] API Error:', data.errorCode, data.errorMsg);
        return [];
      }

      if (text.length > 0) {
        const summary = {
          inputLength: text.length,
          translationCount: data.translation?.length || 0,
          basicCount: data.basic?.explains?.length || 0,
        };
        console.log('[Youdao] OK:', summary);
      }
      
      if (data.basic?.explains && data.basic.explains.length > 0) {
        return data.basic.explains;
      }
      
      if (data.translation && data.translation.length > 0) {
        return data.translation;
      }
      
      console.warn('[Youdao] 无翻译结果');
      return [];
    } catch (error) {
      console.error('[Youdao] Request failed:', error);
      return [];
    }
  }
}

export const youdaoService = new YoudaoService();
