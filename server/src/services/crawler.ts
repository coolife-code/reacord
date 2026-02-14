import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';
import { ProxyAgent } from 'undici';
import { env } from '../utils/config.js';

interface CrawlResult {
  title: string;
  content: string;
  source: string;
}

export class CrawlerService {
  private readonly TIMEOUT = 30000;
  private readonly MAX_RETRIES = 3;
  private readonly MIN_CONTENT_LENGTH = 200;
  private proxyAgent: ProxyAgent | undefined;

  constructor() {
    if (env.proxy) {
      this.proxyAgent = new ProxyAgent(env.proxy);
      console.log(`Using proxy: ${env.proxy}`);
    }
  }

  private getFetchOptions(): RequestInit {
    const options: RequestInit = {
      signal: AbortSignal.timeout(this.TIMEOUT),
    };
    
    if (this.proxyAgent) {
      (options as any).dispatcher = this.proxyAgent;
    }
    
    return options;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private isValidUrl(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  private async checkUrlAccessible(url: string): Promise<boolean> {
    try {
      const response = await fetch(url, {
        method: 'HEAD',
        signal: AbortSignal.timeout(10000),
      });
      return response.ok || response.status === 200;
    } catch {
      return false;
    }
  }

  private isJinaErrorResponse(content: string): boolean {
    const errorIndicators = [
      'Error 404',
      'Not Found',
      'Page not found',
      'does not exist',
      'Warning: Target URL returned error',
      'Failed to fetch',
      'Access denied',
      'Try searching for it instead',
      'This page does not exist',
      '404 Not Found',
      'The page you requested could not be found',
    ];
    
    const lowerContent = content.toLowerCase();
    return errorIndicators.some(indicator => 
      lowerContent.includes(indicator.toLowerCase())
    ) && content.length < 10000;
  }

  private isErrorTitle(title: string): boolean {
    const errorTitles = [
      'Page Not Found',
      'Not Found',
      'Error',
      '404',
      'Sorry',
      'Oops',
    ];
    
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
      console.log(`Content has too many non-Latin characters: Chinese=${chineseChars.length}, Arabic=${arabicChars.length}, Urdu=${urduChars.length}, English=${englishWords.length}`);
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

  private async fetchWithRetry(
    url: string, 
    options: RequestInit, 
    retries = this.MAX_RETRIES
  ): Promise<Response | null> {
    for (let i = 0; i < retries; i++) {
      try {
        const fetchOptions = {
          ...this.getFetchOptions(),
          ...options,
        };
        
        const response = await fetch(url, fetchOptions);
        
        if (response.ok) {
          return response;
        }
        
        if (response.status === 404 || response.status === 410) {
          return null;
        }
        
        await this.sleep(1000 * (i + 1));
      } catch (error) {
        console.log(`Fetch attempt ${i + 1} failed for ${url}:`, error instanceof Error ? error.message : error);
        if (i < retries - 1) {
          await this.sleep(1000 * (i + 1));
        }
      }
    }
    return null;
  }

  private async fetchWithJina(url: string): Promise<string | null> {
    try {
      const jinaUrl = `https://r.jina.ai/${url}`;
      const response = await this.fetchWithRetry(jinaUrl, {
        headers: {
          'Accept': 'text/plain',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      if (!response) {
        return null;
      }

      const content = await response.text();
      
      if (this.isJinaErrorResponse(content)) {
        console.log('Jina Reader returned error page');
        return null;
      }

      return content;
    } catch (error) {
      console.log('Jina Reader fetch failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }

  private async fetchDirect(url: string): Promise<string | null> {
    try {
      const response = await this.fetchWithRetry(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive',
        },
      });

      if (!response) {
        return null;
      }

      return await response.text();
    } catch (error) {
      console.log('Direct fetch failed:', error instanceof Error ? error.message : error);
      return null;
    }
  }

  private parseJinaContent(jinaContent: string, url: string): CrawlResult {
    const sourceUrl = new URL(url);
    
    const titleMatch = jinaContent.match(/^Title:\s*(.+)$/m);
    let title = titleMatch ? titleMatch[1].trim() : '';
    
    if (!title) {
      const firstLine = jinaContent.split('\n')[0];
      title = firstLine.replace(/^#+\s*/, '').trim() || 'Untitled';
    }
    
    const contentStart = jinaContent.indexOf('\n\n');
    let content = contentStart > 0 ? jinaContent.substring(contentStart).trim() : jinaContent;
    
    content = content.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, imgSrc) => {
      try {
        const absoluteSrc = imgSrc.startsWith('http') ? imgSrc : new URL(imgSrc, url).href;
        return `<img src="${absoluteSrc}" alt="${alt}" style="max-width:100%;height:auto;" />`;
      } catch {
        return '';
      }
    });
    
    content = content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
    
    content = content.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    content = content.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    content = content.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    
    content = content.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    content = content.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    
    content = content.replace(/\n\n+/g, '</p><p>');
    content = content.replace(/\n/g, '<br/>');
    content = `<p>${content}</p>`;
    
    return {
      title,
      content,
      source: sourceUrl.hostname,
    };
  }

  private parseHtmlContent(html: string, url: string): CrawlResult | null {
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article || !article.content) {
      return null;
    }

    let content = article.content;
    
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
    };
  }

  async importArticle(url: string): Promise<CrawlResult> {
    if (!this.isValidUrl(url)) {
      throw new Error('无效的 URL 格式');
    }

    console.log(`Crawling article: ${url}`);

    let html = await this.fetchDirect(url);
    let result: CrawlResult | null = null;

    if (html) {
      console.log('Direct fetch succeeded, parsing HTML...');
      result = this.parseHtmlContent(html, url);
    }

    if (!result || !this.isValidArticleContent(result.content, result.title)) {
      console.log('HTML parsing failed or content invalid, trying Jina Reader...');
      const jinaContent = await this.fetchWithJina(url);
      
      if (jinaContent) {
        try {
          const jinaResult = this.parseJinaContent(jinaContent, url);
          if (this.isValidArticleContent(jinaResult.content, jinaResult.title)) {
            result = jinaResult;
          }
        } catch (error) {
          console.log('Jina content parsing failed:', error);
        }
      }
    }

    if (!result || !this.isValidArticleContent(result.content, result.title)) {
      throw new Error('无法获取有效的文章内容');
    }

    console.log(`Successfully crawled: ${result.title} (${result.content.length} chars)`);
    return result;
  }

  async testUrl(url: string): Promise<{ accessible: boolean; error?: string }> {
    if (!this.isValidUrl(url)) {
      return { accessible: false, error: '无效的 URL 格式' };
    }

    const accessible = await this.checkUrlAccessible(url);
    return { 
      accessible,
      error: accessible ? undefined : 'URL 无法访问'
    };
  }
}

export const crawlerService = new CrawlerService();
