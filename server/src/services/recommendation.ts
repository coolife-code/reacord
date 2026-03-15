import { env } from '../utils/config.js';
import { prisma } from '../utils/db.js';
import { crawlerService } from './crawler.js';

interface SearchResultArticle {
  title: string;
  url: string;
  source: string;
  summary: string;
}

interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface TavilyResponse {
  query: string;
  answer: string;
  results: TavilyResult[];
}

interface VolcengineChatResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class RecommendationService {
  private bailianApiKey = env.bailian.apiKey;
  private bailianApiUrl = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
  private tavilyApiKey = env.tavily.apiKey;
  private tavilyApiUrl = 'https://api.tavily.com/search';

  async generateSearchKeywords(query: string): Promise<string[]> {
    if (!this.bailianApiKey) {
      throw new Error('BAILIAN_API_KEY not configured');
    }

    const prompt = `用户想要搜索关于"${query}"的英文文章。

请根据用户的查询，生成 2-3 个适合在搜索引擎中使用的英文关键词或短语。

要求:
1. 关键词应该是英文，便于在国际搜索引擎中搜索
2. 关键词要具体、精准，能找到高质量的文章
3. 优先搜索以下类型的文章：
   - 有趣、轻松的文章
   - 好玩的科普知识
   - 奇闻趣事、生活趣闻
   - 科技趣闻、新奇发明
5. 每个关键词独立成行

返回格式 (JSON数组):
["keyword1", "keyword2", "keyword3"]

只返回JSON数组，不要其他内容。`;

    try {
      const response = await fetch(this.bailianApiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.bailianApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'doubao-seed-1-6-lite-251015',
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Generate keywords API error:', errorText);
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = (await response.json()) as VolcengineChatResponse;
      const content = data.choices[0]?.message?.content || '';
      
      console.log('Keywords generation response:', content);

      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error('No JSON array found in keywords response:', content);
        return [query];
      }

      const keywords = JSON.parse(jsonMatch[0]) as string[];
      console.log('Generated keywords:', keywords);
      return keywords.filter(k => k && k.trim().length > 0);
    } catch (error) {
      console.error('Generate keywords error:', error);
      return [query];
    }
  }

  // 需要排除的视频/社交媒体网站域名
  private readonly EXCLUDED_DOMAINS = [
    'youtube.com',
    'youtu.be',
    'vimeo.com',
    'tiktok.com',
    'instagram.com',
    'facebook.com',
    'twitter.com',
    'x.com',
    'reddit.com',
    'pinterest.com',
    'twitch.tv',
    'dailymotion.com',
    'bilibili.com',
    'douyin.com',
    'kuaishou.com',
  ];

  private isVideoSite(url: string): boolean {
    try {
      const hostname = new URL(url).hostname.toLowerCase();
      return this.EXCLUDED_DOMAINS.some(domain => 
        hostname === domain || hostname.endsWith('.' + domain)
      );
    } catch {
      return false;
    }
  }

  async searchWithTavily(keywords: string[]): Promise<TavilyResult[]> {
    if (!this.tavilyApiKey) {
      throw new Error('TAVILY_API_KEY not configured');
    }

    const allResults: TavilyResult[] = [];
    const seenUrls = new Set<string>();

    for (const keyword of keywords) {
      try {
        console.log(`Searching Tavily with keyword: ${keyword}`);
        
        const response = await fetch(this.tavilyApiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.tavilyApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query: keyword,
            search_depth: 'basic',
            max_results: 10,
            include_answer: false,
            include_raw_content: false,
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Tavily API error:', errorText);
          continue;
        }

        const data = (await response.json()) as TavilyResponse;
        console.log(`Tavily returned ${data.results?.length || 0} results for keyword: ${keyword}`);

        for (const result of data.results || []) {
          // 排除视频网站
          if (this.isVideoSite(result.url)) {
            console.log(`Skipping video site: ${result.url}`);
            continue;
          }
          
          if (!seenUrls.has(result.url)) {
            seenUrls.add(result.url);
            allResults.push(result);
          }
        }
      } catch (error) {
        console.error(`Tavily search error for keyword "${keyword}":`, error);
      }
    }

    console.log(`Total unique results from Tavily (excluding video sites): ${allResults.length}`);
    return allResults.sort((a, b) => b.score - a.score);
  }

  async selectArticlesFromResults(
    results: TavilyResult[],
    originalQuery: string
  ): Promise<SearchResultArticle[]> {
    if (!this.bailianApiKey) {
      throw new Error('BAILIAN_API_KEY not configured');
    }

    if (results.length === 0) {
      console.log('No results to select from');
      return [];
    }

    const resultsInfo = results.map((r, i) => ({
      index: i,
      title: r.title,
      url: r.url,
      content: r.content.substring(0, 300),
      score: r.score,
    }));

    const prompt = `用户原始查询: "${originalQuery}"

以下是搜索到的文章列表，请从中挑选 1-3 篇最适合英语学习者阅读的文章。

文章列表:
${JSON.stringify(resultsInfo, null, 2)}

挑选标准:
0. 文章必须是文章，不能是视频、播客等其他类型
1. 文章难度适中，适合中级英语学习者
2. 优先选择有趣、轻松的内容类型：
   - 娱乐八卦、明星动态
   - 有趣的科普知识、冷知识
   - 奇闻趣事、生活趣闻
   - 流行文化、时尚潮流
   - 科技趣闻、新奇发明
3. 内容有趣味性，能激发阅读兴趣
4. 来源可靠，避免低质量内容

返回格式 (JSON数组):
[
  {
    "index": 文章在列表中的索引,
    "title": "文章标题",
    "url": "文章链接",
    "source": "来源网站（从URL提取域名）",
    "summary": "中文简介，30字左右"
  }
]

只返回JSON数组，不要其他内容。`;

    try {
      const response = await fetch(this.bailianApiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.bailianApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'doubao-seed-1-6-lite-251015',
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.3,
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Select articles API error:', errorText);
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = (await response.json()) as VolcengineChatResponse;
      const content = data.choices[0]?.message?.content || '';
      
      console.log('Selection response:', content.substring(0, 500));

      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error('No JSON array found in selection response:', content);
        return [];
      }

      const selectedArticles = JSON.parse(jsonMatch[0]) as Array<{
        index: number;
        title: string;
        url: string;
        source: string;
        summary: string;
      }>;

      const validArticles = selectedArticles.filter(
        a => a.title && a.url && a.url.startsWith('http')
      );

      console.log(`Selected ${validArticles.length} articles`);
      return validArticles;
    } catch (error) {
      console.error('Select articles error:', error);
      return [];
    }
  }

  async searchArticles(query: string): Promise<SearchResultArticle[]> {
    console.log(`Starting search for query: ${query}`);

    const keywords = await this.generateSearchKeywords(query);
    if (keywords.length === 0) {
      console.log('No keywords generated, using original query');
      keywords.push(query);
    }

    const tavilyResults = await this.searchWithTavily(keywords);
    if (tavilyResults.length === 0) {
      console.log('No results from Tavily');
      return [];
    }

    const selectedArticles = await this.selectArticlesFromResults(tavilyResults, query);
    return selectedArticles;
  }

  async createRecommendationsFromSearch(
    query: string
  ): Promise<{ id: number; title: string; source: string; summary: string; url: string; coverImage?: string }[]> {
    const searchResults = await this.searchArticles(query);
    const createdArticles: { id: number; title: string; source: string; summary: string; url: string; coverImage?: string }[] = [];

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const recommendDate = new Date(`${year}-${month}-${day}`);

    for (const result of searchResults.slice(0, 10)) {
      try {
        const existing = await prisma.article.findFirst({
          where: { url: result.url },
        });

        if (existing) {
          if (!existing.recommendDate) {
            await prisma.article.update({
              where: { id: existing.id },
              data: { recommendDate },
            });
          }
          createdArticles.push({
            id: existing.id,
            title: existing.title,
            source: existing.source || result.source,
            summary: existing.summary || result.summary,
            url: existing.url || '',
            coverImage: existing.coverImage || undefined,
          });
          continue;
        }

        console.log(`Crawling article: ${result.url}`);
        let crawled;
        try {
          crawled = await crawlerService.importArticle(result.url);
        } catch (crawlError) {
          console.error(`Failed to crawl ${result.url}:`, crawlError);
          crawled = {
            title: result.title,
            source: result.source,
            content: '',
            coverImage: undefined,
          };
        }

        const article = await prisma.article.create({
          data: {
            title: result.title || crawled.title,
            source: result.source || crawled.source,
            content: crawled.content,
            url: result.url,
            summary: result.summary,
            coverImage: crawled.coverImage,
            recommendDate,
          },
        });

        createdArticles.push({
          id: article.id,
          title: article.title,
          source: article.source || '',
          summary: article.summary || '',
          url: article.url || '',
          coverImage: article.coverImage || undefined,
        });

        console.log(`Created article ${article.id}: ${article.title}`);
      } catch (error) {
        console.error(`Failed to process article ${result.url}:`, error);
      }
    }

    return createdArticles;
  }
}

export const recommendationService = new RecommendationService();
