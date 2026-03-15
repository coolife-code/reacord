import { env } from '../utils/config.js';
import { prisma } from '../utils/db.js';
import { crawlerService } from './crawler.js';

interface Recommendation {
  title: string;
  summary: string;
  source: string;
  url: string;
}

const RSS_FEEDS = [
  { url: 'https://www.globaltimes.cn/rss/outbrain.xml', source: 'Global Times', category: 'news' },
  { url: 'https://feeds.npr.org/1001/rss.xml', source: 'NPR', category: 'news' },
  { url: 'https://feeds.npr.org/1006/rss.xml', source: 'NPR Health', category: 'health' },
  { url: 'https://feeds.npr.org/1019/rss.xml', source: 'NPR Science', category: 'science' },
  { url: 'https://feeds.npr.org/1004/rss.xml', source: 'NPR Business', category: 'business' },
  { url: 'https://www.espn.com/espn/rss/news', source: 'ESPN', category: 'sports' },
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC World', category: 'news' },
  { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', source: 'BBC Science', category: 'science' },
  { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', source: 'BBC Tech', category: 'tech' },
];

const FALLBACK_ARTICLES: Recommendation[] = [
  { title: "The amazing benefits of being bilingual", url: "https://www.bbc.com/future/article/20160811-the-amazing-benefits-of-being-bilingual", source: "BBC Future", summary: "探讨掌握多种语言对大脑认知功能的积极影响。" },
  { title: "The world's plastic pollution crisis, explained", url: "https://www.nationalgeographic.com/environment/article/plastic-pollution", source: "National Geographic", summary: "介绍全球塑料污染问题及其应对措施。" },
  { title: "How to Read Body Language", url: "https://www.verywellmind.com/understand-body-language-and-facial-expressions-4147228", source: "Verywell Mind", summary: "介绍如何理解他人的非语言沟通。" },
];

export class BailianService {
  private apiKey = env.bailian.apiKey;
  private apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

  private async fetchFromRSS(): Promise<Recommendation[]> {
    const articles: Recommendation[] = [];
    
    for (const feed of RSS_FEEDS) {
      try {
        const response = await fetch(feed.url, {
          signal: AbortSignal.timeout(15000),
        });
        
        if (!response.ok) continue;
        
        const xml = await response.text();
        const itemMatches = xml.matchAll(/<item>([\s\S]*?)<\/item>/g);
        
        for (const match of itemMatches) {
          const item = match[1];
          const titleMatch = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/) || item.match(/<title>(.*?)<\/title>/);
          const linkMatch = item.match(/<link>(.*?)<\/link>/);
          const descMatch = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/) || item.match(/<description>(.*?)<\/description>/);
          
          if (titleMatch && linkMatch) {
            const title = titleMatch[1].trim();
            if (title && !title.includes('Advertisement') && title.length > 10) {
              articles.push({
                title,
                url: linkMatch[1].trim(),
                source: feed.source,
                summary: descMatch ? descMatch[1].trim().substring(0, 100) : '',
                category: feed.category,
              } as any);
            }
          }
          
          if (articles.length >= 15) break;
        }
        
        if (articles.length >= 15) break;
      } catch (error) {
        console.log(`RSS fetch failed for ${feed.url}:`, error);
      }
    }
    
    return articles;
  }

  private async searchWithAI(): Promise<Recommendation[]> {
    if (!this.apiKey) return [];

    const prompt = `Search for 10 REAL English news articles suitable for English learners. Use web search to find articles published in the last 7 days.

REQUIREMENTS:
1. Use web search to find REAL, CURRENT articles
2. Articles must be from accessible sources (avoid paywalled sites)
3. Topics: technology, health, science, culture, education, environment
4. Each article must have a working URL

OUTPUT FORMAT - Return ONLY a JSON array:
[{"title":"Article Title","url":"https://...","source":"Website","summary":"中文摘要"}]

Only include articles you verified through search.`;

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
        signal: AbortSignal.timeout(60000),
      });

      if (!response.ok) return [];

      const data = await response.json() as { choices: { message: { content: string } }[] };
      const content = data.choices[0]?.message?.content || '[]';
      
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) return [];
      
      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.log('AI search failed:', error);
      return [];
    }
  }

  async generateDailyRecommend(): Promise<number[]> {
    console.log('Generating daily recommendations...');
    
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const recommendDate = new Date(`${year}-${month}-${day}`);

    const articleIds: number[] = [];
    
    const rssArticles = await this.fetchFromRSS();
    console.log(`Found ${rssArticles.length} articles from RSS`);
    
    const aiArticles = await this.searchWithAI();
    console.log(`Found ${aiArticles.length} articles from AI search`);
    
    const allArticles = [...rssArticles, ...aiArticles, ...FALLBACK_ARTICLES].slice(0, 20);
    
    for (const rec of allArticles) {
      if (articleIds.length >= 20) break;
      
      try {
        const existing = await prisma.article.findFirst({
          where: { url: rec.url },
        });

        if (existing) {
          if (!existing.recommendDate) {
            await prisma.article.update({
              where: { id: existing.id },
              data: { recommendDate },
            });
          }
          articleIds.push(existing.id);
          console.log(`Article already exists: ${rec.title}`);
          continue;
        }

        console.log(`Crawling article: ${rec.url}`);
        const crawled = await crawlerService.importArticle(rec.url);
        
        const article = await prisma.article.create({
          data: {
            title: rec.title || crawled.title,
            source: rec.source || crawled.source,
            content: crawled.content,
            url: rec.url,
            summary: rec.summary || `来自 ${rec.source} 的英语学习文章。`,
            coverImage: crawled.coverImage,
            recommendDate,
          },
        });

        articleIds.push(article.id);
        console.log(`Created article ${article.id}: ${rec.title}`);
      } catch (error) {
        console.error(`Failed to process article ${rec.url}:`, error);
      }
    }

    console.log(`Generated ${articleIds.length} articles`);
    return articleIds;
  }
}

export const bailianService = new BailianService();
