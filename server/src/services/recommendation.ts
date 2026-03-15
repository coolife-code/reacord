import { env } from '../utils/config.js';
import { prisma } from '../utils/db.js';
import { crawlerService } from './crawler.js';

interface SearchResultArticle {
  title: string;
  url: string;
  source: string;
  summary: string;
}

interface VolcengineResponse {
  id: string;
  output: Array<{
    type: string;
    role?: string;
    content?: Array<{
      type: string;
      text?: string;
    }>;
  }>;
}

export class RecommendationService {
  private apiKey = env.bailian.apiKey;
  private apiUrl = 'https://ark.cn-beijing.volces.com/api/v3/responses';

  async searchArticles(query: string): Promise<SearchResultArticle[]> {
    if (!this.apiKey) {
      throw new Error('BAILIAN_API_KEY not configured');
    }

    const prompt = `搜索关于"${query}"的英文文章，适合英语学习者阅读。

你必须使用联网搜索工具(web_search)来查找真实的、可访问的英文文章。

要求:
1. 文章难度适中，适合中级英语学习者
2. 优先选择新闻、科普、文化类文章
3. 避免付费墙内容
4. 返回具体的文章URL（必须是具体文章页面，不要返回分类页面或列表页面）
5. URL必须包含完整的文章路径，例如：https://example.com/news/article-title-123456

返回格式 (必须是JSON数组):
[
  {
    "title": "文章英文标题",
    "url": "文章链接",
    "source": "来源网站",
    "summary": "中文简介，30字左右"
  }
]

请搜索并返回 1-3 篇真实的文章。`;

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'doubao-seed-1-6-lite-251015',
          input: [
            {
              role: 'user',
              content: prompt,
            },
          ],
          tools: [
            {
              type: 'web_search',
              max_keyword: 2,
            },
          ],
        }),
        signal: AbortSignal.timeout(90000), // 90秒超时
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Volcengine API error:', errorText);
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = (await response.json()) as VolcengineResponse;
      console.log('Volcengine API response received, id:', data.id);

      // 从 output 数组中找到 message 类型的输出
      const messageOutput = data.output?.find((item) => item.type === 'message');
      if (!messageOutput) {
        console.error('No message output found in response:', data.output);
        return [];
      }

      // 获取 content 中的文本
      console.log('Message output content:', JSON.stringify(messageOutput.content, null, 2));
      
      let content = '';
      if (Array.isArray(messageOutput.content)) {
        // 尝试找到 text 或 output_text 类型的 content
        const textContent = messageOutput.content.find((c) => c.type === 'text' || c.type === 'output_text');
        if (textContent?.text) {
          content = textContent.text;
        } else if (messageOutput.content.length > 0 && messageOutput.content[0].text) {
          // 如果第一个元素有 text 字段
          content = messageOutput.content[0].text;
        }
      }
      
      if (!content) {
        console.error('No text content in message output, full output:', JSON.stringify(messageOutput, null, 2));
        return [];
      }

      console.log('AI response content:', content.substring(0, 500));

      // 清理 AI 返回的内容，移除网页引用等不必要的信息
      let cleanedContent = content
        // 移除 url_citation 对象
        .replace(/\{\s*"type":\s*"url_citation"[\s\S]*?\}\s*,?/g, '')
        // 移除 logo_url 相关
        .replace(/"logo_url":\s*"[^"]*"\s*,?/g, '')
        // 移除 site_name 相关
        .replace(/"site_name":\s*"[^"]*"\s*,?/g, '')
        // 移除 publish_time 相关
        .replace(/"publish_time":\s*"[^"]*"\s*,?/g, '')
        // 移除多余的逗号
        .replace(/,\s*([}\]])/g, '$1')
        // 移除连续的逗号
        .replace(/,\s*,/g, ',');

      console.log('Cleaned content:', cleanedContent.substring(0, 500));

      // 提取 JSON 数组
      const jsonMatch = cleanedContent.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.error('No JSON array found in response:', cleanedContent);
        return [];
      }

      try {
        const articles = JSON.parse(jsonMatch[0]) as SearchResultArticle[];
        console.log(`Parsed ${articles.length} articles from AI response`);
        return articles.filter((a) => a.title && a.url && a.url.startsWith('http'));
      } catch (parseError) {
        console.error('Failed to parse JSON:', parseError);
        console.error('JSON content:', jsonMatch[0].substring(0, 1000));
        return [];
      }
    } catch (error) {
      console.error('Search articles error:', error);
      throw error;
    }
  }

  async createRecommendationsFromSearch(
    query: string
  ): Promise<{ id: number; title: string; source: string; summary: string; url: string }[]> {
    const searchResults = await this.searchArticles(query);
    const createdArticles: { id: number; title: string; source: string; summary: string; url: string }[] = [];

    // 获取今天的日期
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const recommendDate = new Date(`${year}-${month}-${day}`);

    for (const result of searchResults.slice(0, 10)) {
      try {
        // 检查是否已存在
        const existing = await prisma.article.findFirst({
          where: { url: result.url },
        });

        if (existing) {
          // 更新推荐日期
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
          });
          continue;
        }

        // 爬取文章内容
        console.log(`Crawling article: ${result.url}`);
        let crawled;
        try {
          crawled = await crawlerService.importArticle(result.url);
        } catch (crawlError) {
          console.error(`Failed to crawl ${result.url}:`, crawlError);
          // 即使爬取失败，也创建文章记录
          crawled = {
            title: result.title,
            source: result.source,
            content: '',
          };
        }

        // 创建文章记录
        const article = await prisma.article.create({
          data: {
            title: result.title || crawled.title,
            source: result.source || crawled.source,
            content: crawled.content,
            url: result.url,
            summary: result.summary,
            recommendDate,
          },
        });

        createdArticles.push({
          id: article.id,
          title: article.title,
          source: article.source || '',
          summary: article.summary || '',
          url: article.url || '',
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
