import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

export class CrawlerService {
  async importArticle(url: string): Promise<{ title: string; content: string; source: string }> {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const html = await response.text();
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    if (!article) {
      throw new Error('无法解析文章内容');
    }

    let content = article.content || '';
    
    content = content.replace(/<img[^>]*src=["']([^"']+)["'][^>]*>/gi, (match, src) => {
      const absoluteSrc = new URL(src, url).href;
      return `<img src="${absoluteSrc}" style="max-width:100%;height:auto;" />`;
    });

    const sourceUrl = new URL(url);
    return {
      title: article.title,
      content,
      source: sourceUrl.hostname,
    };
  }
}

export const crawlerService = new CrawlerService();
