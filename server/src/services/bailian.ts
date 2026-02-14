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
    
    const prompt = `Please recommend 20 real English articles, news or blog posts suitable for Chinese students to learn English. Cover various fields like technology, business, health, culture, education, environment, psychology, and society.

Requirements:
1. Only recommend readable text articles, NOT videos, podcasts, or multimedia content
2. Only recommend real articles with accessible URLs
3. Prefer sources like: VOA Learning English, BBC Learning English, CNN, The Guardian, NPR, National Geographic, Scientific American, Medium, TechCrunch
4. Each article must have a working https URL
5. Do NOT include YouTube, TED Talks, or any video/audio content

Return JSON array only, no other content:
[{"title":"English Title","summary":"中文摘要50字以内","source":"Website Name","url":"https://..."}]`;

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
          enable_search: true,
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
