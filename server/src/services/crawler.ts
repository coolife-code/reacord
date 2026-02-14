import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

export class CrawlerService {
  private async fetchWithJina(url: string): Promise<string | null> {
    try {
      const jinaUrl = `https://r.jina.ai/${url}`;
      const response = await fetch(jinaUrl, {
        headers: {
          'Accept': 'text/plain',
        },
        signal: AbortSignal.timeout(30000),
      });
      
      if (response.ok) {
        return await response.text();
      }
      return null;
    } catch {
      return null;
    }
  }

  private async fetchDirect(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
        signal: AbortSignal.timeout(30000),
      });

      if (response.ok) {
        return await response.text();
      }
      return null;
    } catch {
      return null;
    }
  }

  async importArticle(url: string): Promise<{ title: string; content: string; source: string }> {
    let html = await this.fetchDirect(url);
    
    if (!html) {
      console.log('Direct fetch failed, trying Jina Reader...');
      const jinaContent = await this.fetchWithJina(url);
      
      if (jinaContent) {
        const sourceUrl = new URL(url);
        const titleMatch = jinaContent.match(/^Title:\s*(.+)$/m);
        const title = titleMatch ? titleMatch[1] : 'Untitled';
        
        const contentStart = jinaContent.indexOf('\n\n');
        let content = contentStart > 0 ? jinaContent.substring(contentStart).trim() : jinaContent;
        
        content = content.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt, imgSrc) => {
          const absoluteSrc = imgSrc.startsWith('http') ? imgSrc : new URL(imgSrc, url).href;
          return `<img src="${absoluteSrc}" alt="${alt}" style="max-width:100%;height:auto;" />`;
        });
        
        content = content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
        
        content = content.replace(/^### (.+)$/gm, '<h3>$1</h3>');
        content = content.replace(/^## (.+)$/gm, '<h2>$1</h2>');
        content = content.replace(/^# (.+)$/gm, '<h1>$1</h1>');
        
        content = content.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        content = content.replace(/\*([^*]+)\*/g, '<em>$1</em>');
        
        content = content.replace(/\n\n/g, '</p><p>');
        content = content.replace(/\n/g, '<br/>');
        content = `<p>${content}</p>`;
        
        return {
          title,
          content,
          source: sourceUrl.hostname,
        };
      }
      
      throw new Error('无法获取文章内容，请检查网络连接或尝试其他链接');
    }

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
