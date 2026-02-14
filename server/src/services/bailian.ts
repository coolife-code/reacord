import { env } from '../utils/config.js';

interface Recommendation {
  title: string;
  summary: string;
  source: string;
  url: string;
}

export class BailianService {
  private apiKey = env.bailian.apiKey;
  private apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

  async generateDailyRecommend(): Promise<Recommendation[]> {
    console.log('Calling AI API with key:', this.apiKey ? 'set' : 'not set');
    
    const prompt = `推荐20篇今日热门或高质量英语学习文章，适合中国学生阅读。涵盖以下领域（每个领域2-3篇）：
- 科技与人工智能
- 商业与经济
- 健康与生活方式
- 文化与艺术
- 教育与学习
- 环境与自然
- 心理与思维
- 社会与人文

返回JSON数组格式，不要有其他内容：
[{"title":"标题","summary":"50字以内摘要","source":"来源网站","url":"文章链接"}]`;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'deepseek-v3-2-251201',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
      });

      console.log('AI API response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('AI API error:', errorText);
        return [];
      }

      const data = await response.json() as { choices: { message: { content: string } }[] };
      const content = data.choices[0]?.message?.content || '[]';
      console.log('AI API response content:', content);

      try {
        const jsonMatch = content.match(/\[[\s\S]*\]/);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      } catch {
        return [];
      }
    } catch (error) {
      console.error('Failed to call AI API:', error);
      return [];
    }
  }
}

export const bailianService = new BailianService();
