import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';
import { env } from '../utils/config.js';

interface CrawlResult {
  title: string;
  content: string;
  source: string;
  coverImage?: string;
}

export class CrawlerService {
  private readonly TIMEOUT = 30000;
  private readonly MIN_CONTENT_LENGTH = 200;

  private isValidUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  private isErrorTitle(title: string): boolean {
    const errorTitles = ['Page Not Found', 'Not Found', 'Error', '404', 'Sorry', 'Oops'];
    const lowerTitle = title.toLowerCase();
    return errorTitles.some(et => lowerTitle.includes(et.toLowerCase()));
  }

  private isEnglishContent(content: string): boolean {
    const textContent = content.replace(/<[^>]+>/g, '').trim();
    const englishWords = textContent.match(/[a-zA-Z]+/g) || [];
    const chineseChars = textContent.match(/[\u4e00-\u9fa5]/g) || [];
    const arabicChars = textContent.match(/[\u0600-\u06FF]/g) || [];
    const urduChars = textContent.match(/[\u0750-\u077F]/g) || [];
    
    const nonLatinChars = chineseChars.length + arabicChars.length + urduChars.length;
    
    if (nonLatinChars > englishWords.length * 0.3) {
      console.log(`Content has too many non-Latin characters`);
      return false;
    }
    
    return englishWords.length >= 50;
  }

  private isValidArticleContent(content: string, title?: string): boolean {
    if (!content || content.length < this.MIN_CONTENT_LENGTH) {
      return false;
    }
    
    if (title && this.isErrorTitle(title)) {
      console.log(`Title indicates error page: ${title}`);
      return false;
    }
    
    const textContent = content.replace(/<[^>]+>/g, '').trim();
    const wordCount = textContent.split(/\s+/).filter(w => w.length > 0).length;
    
    if (wordCount < 50) {
      return false;
    }

    if (!this.isEnglishContent(content)) {
      console.log('Content is not primarily English');
      return false;
    }
    
    return true;
  }

  private async fetchWithScrapingBee(url: string): Promise<string | null> {
    const apiKey = env.scrapingbee.apiKey;
    if (!apiKey) {
      console.log('ScrapingBee API key not configured');
      return null;
    }

    try {
      const params = new URLSearchParams({
        api_key: apiKey,
        url: url,
        render_js: 'false',
        premium_proxy: 'true',
        country_code: 'us',
      });

      const scrapingbeeUrl = `https://app.scrapingbee.com/api/v1?${params.toString()}`;
      console.log(`ScrapingBee fetching: ${url}`);
      
      const response = await fetch(scrapingbeeUrl, {
        signal: AbortSignal.timeout(this.TIMEOUT),
        headers: { 'Accept': 'text/html' },
      });

      const content = await response.text();
      
      if (content.length < 100) {
        console.log('ScrapingBee returned too short content');
        return null;
      }

      if (!response.ok) {
        const lowerContent = content.toLowerCase();
        const errorIndicators = ['404 not found', 'page not found', 'error 404', 'does not exist'];
        const isErrorPage = errorIndicators.some(indicator => lowerContent.includes(indicator));
        
        if (isErrorPage && content.length < 5000) {
          console.log(`ScrapingBee failed with status ${response.status}, error page`);
          return null;
        }
      }

      console.log(`ScrapingBee succeeded: ${content.length} chars`);
      return content;
    } catch (error) {
      console.log('ScrapingBee failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }

  private extractCoverImage(html: string, url: string): string | undefined {
    const dom = new JSDOM(html, { url });
    const doc = dom.window.document;

    console.log(`Extracting cover image for: ${url}`);

    // 1. 尝试获取 Open Graph 图片 (og:image)
    const ogImage = doc.querySelector('meta[property="og:image"]')?.getAttribute('content');
    console.log(`  - og:image: ${ogImage || 'not found'}`);
    if (ogImage) {
      try {
        const coverUrl = new URL(ogImage, url).href;
        console.log(`  - Using og:image: ${coverUrl}`);
        return coverUrl;
      } catch {
        console.log(`  - Invalid og:image URL`);
      }
    }

    // 2. 尝试获取 Twitter Card 图片
    const twitterImage = doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content');
    console.log(`  - twitter:image: ${twitterImage || 'not found'}`);
    if (twitterImage) {
      try {
        const coverUrl = new URL(twitterImage, url).href;
        console.log(`  - Using twitter:image: ${coverUrl}`);
        return coverUrl;
      } catch {
        console.log(`  - Invalid twitter:image URL`);
      }
    }

    // 3. 尝试获取第一张有意义的图片（排除小图标、广告等）
    const images = doc.querySelectorAll('img');
    console.log(`  - Found ${images.length} images`);
    
    for (const img of images) {
      const src = img.getAttribute('src');
      if (!src) continue;

      // 排除常见的非内容图片
      const lowerSrc = src.toLowerCase();
      if (lowerSrc.includes('logo') || 
          lowerSrc.includes('icon') || 
          lowerSrc.includes('avatar') ||
          lowerSrc.includes('button') ||
          lowerSrc.includes('banner') ||
          lowerSrc.includes('ad') ||
          lowerSrc.includes('tracking')) {
        continue;
      }

      // 检查图片尺寸（如果有的话）
      const width = parseInt(img.getAttribute('width') || '0');
      const height = parseInt(img.getAttribute('height') || '0');
      if ((width > 0 && width < 200) || (height > 0 && height < 150)) {
        continue; // 太小的图片可能是图标
      }

      try {
        const coverUrl = new URL(src, url).href;
        console.log(`  - Using first valid image: ${coverUrl}`);
        return coverUrl;
      } catch {
        continue;
      }
    }

    console.log(`  - No cover image found`);
    return undefined;
  }

  private parseHtmlContent(html: string, url: string): CrawlResult | null {
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article || !article.content) {
      return null;
    }

    let content = article.content;
    
    // 从原始 HTML 中提取封面图片（在 Readability 处理前）
    const coverImage = this.extractCoverImage(html, url);
    
    content = content.replace(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi, (match, src) => {
      try {
        const absoluteSrc = new URL(src, url).href;
        return `<img src="${absoluteSrc}" style="max-width:100%;height:auto;" />`;
      } catch {
        return '';
      }
    });

    const sourceUrl = new URL(url);
    return {
      title: article.title || 'Untitled',
      content,
      source: sourceUrl.hostname,
      coverImage,
    };
  }

  async importArticle(url: string): Promise<CrawlResult> {
    if (!this.isValidUrl(url)) {
      throw new Error('无效的 URL 格式');
    }

    console.log(`Crawling: ${url}`);

    const html = await this.fetchWithScrapingBee(url);
    if (!html) {
      throw new Error('ScrapingBee 请求失败');
    }

    const result = this.parseHtmlContent(html, url);
    if (!result || !this.isValidArticleContent(result.content, result.title)) {
      throw new Error('无法解析有效的文章内容');
    }

    console.log(`Crawled: ${result.title} (${result.content.length} chars)`);
    return result;
  }

  async testUrl(url: string): Promise<{ accessible: boolean; error?: string }> {
    if (!this.isValidUrl(url)) {
      return { accessible: false, error: '无效的 URL 格式' };
    }

    try {
      const response = await fetch(url, {
        method: 'HEAD',
        signal: AbortSignal.timeout(10000),
      });
      return { accessible: response.ok, error: response.ok ? undefined : `HTTP ${response.status}` };
    } catch (error) {
      return { accessible: false, error: error instanceof Error ? error.message : '请求失败' };
    }
  }
}

export const crawlerService = new CrawlerService();
