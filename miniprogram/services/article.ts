import type { Article, ApiResponse } from '../types'
import { get, post, del, postWithLongTimeout } from '../utils/request'
import { cacheManager, CacheKeys } from '../utils/cache'
import { CacheConfig } from '../utils/config'
import { localArticleService } from './localArticle'

export const articleApi = {
  async getList(page = 1, keyword = '', forceRefresh = false): Promise<{ list: Article[]; total: number }> {
    const cacheKey = CacheKeys.ARTICLE_LIST(page, keyword)
    
    if (!forceRefresh) {
      const cached = cacheManager.get<{ list: Article[]; total: number }>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const params = `page=${page}&keyword=${encodeURIComponent(keyword)}`
    const result = await get<{ list: Article[]; total: number }>(`/articles?${params}`)
    
    cacheManager.set(cacheKey, result, CacheConfig.ARTICLE_LIST)
    return result
  },

  async getDetail(id: number, forceRefresh = false): Promise<Article> {
    const cacheKey = CacheKeys.ARTICLE_DETAIL(id)
    
    const localArticle = localArticleService.getById(id)
    if (localArticle && !forceRefresh) {
      return {
        id: localArticle.id,
        title: localArticle.title,
        source: localArticle.source,
        content: localArticle.content,
        url: localArticle.url,
        summary: localArticle.summary,
        added_at: localArticle.added_at
      }
    }
    
    if (!forceRefresh) {
      const cached = cacheManager.get<Article>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const result = await get<Article>(`/articles/${id}`)
    cacheManager.set(cacheKey, result, CacheConfig.ARTICLE_DETAIL)
    return result
  },

  async getRecommend(date?: string, forceRefresh = false): Promise<Article[]> {
    const cacheKey = CacheKeys.RECOMMEND(date)
    
    if (!forceRefresh) {
      const cached = cacheManager.get<Article[]>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const params = date ? `?date=${date}` : ''
    const result = await get<Article[]>(`/articles/recommend${params}`)
    
    cacheManager.set(cacheKey, result, CacheConfig.RECOMMEND)
    return result
  },

  async create(url: string, title?: string): Promise<Article> {
    const result = await post<Article>('/articles', { url, title })
    cacheManager.clearByKeyPattern('article_list')
    return result
  },

  async addToLibrary(articleId: number): Promise<ApiResponse<unknown>> {
    const result = await post<ApiResponse<unknown>>('/articles/add-to-library', { articleId })
    cacheManager.clearByKeyPattern('article_list')
    return result
  },

  async searchRecommendations(query: string): Promise<{ articles: Article[]; count: number; success: boolean }> {
    // 使用长超时，因为 AI 搜索可能需要 30-60 秒
    const result = await postWithLongTimeout<{ articles: Article[]; count: number; success: boolean }>('/recommendations/search', { query })
    // 清除推荐缓存，以便获取新搜索的文章
    cacheManager.clearByKeyPattern('recommend')
    return result
  },

  async delete(id: number): Promise<ApiResponse<unknown>> {
    const result = await del<ApiResponse<unknown>>(`/articles/${id}`)
    cacheManager.clearByKeyPattern('article_list')
    cacheManager.remove(CacheKeys.ARTICLE_DETAIL(id))
    localArticleService.remove(id)
    return result
  },

  saveToLocal(article: Article): boolean {
    return localArticleService.save(article)
  },

  removeFromLocal(id: number): boolean {
    return localArticleService.remove(id)
  },

  getLocalArticle(id: number) {
    return localArticleService.getById(id)
  },

  getAllLocalArticles() {
    return localArticleService.getAll()
  },

  isSavedLocally(id: number): boolean {
    return localArticleService.isSaved(id)
  }
}
