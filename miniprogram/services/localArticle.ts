import type { StoredArticle } from '../types/storage'
import type { Article } from '../types'
import { storageManager } from '../utils/storage'

class LocalArticleService {
  getAll(): StoredArticle[] {
    return storageManager.getAllArticles()
  }

  getById(id: number): StoredArticle | null {
    return storageManager.getArticleById(id)
  }

  save(article: Article): boolean {
    const storedArticle: StoredArticle = {
      ...article,
      content: article.content || '',
      saved_at: new Date().toISOString()
    }
    return storageManager.saveArticle(storedArticle)
  }

  remove(id: number): boolean {
    return storageManager.removeArticle(id)
  }

  isSaved(id: number): boolean {
    return this.getById(id) !== null
  }

  search(keyword: string): StoredArticle[] {
    const articles = this.getAll()
    const lowerKeyword = keyword.toLowerCase()
    return articles.filter(a => 
      a.title.toLowerCase().includes(lowerKeyword) ||
      a.source.toLowerCase().includes(lowerKeyword)
    )
  }

  count(): number {
    return this.getAll().length
  }
}

export const localArticleService = new LocalArticleService()
