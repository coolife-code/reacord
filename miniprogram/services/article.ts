import type { Article, ApiResponse } from '../types'
import { get, post, del } from '../utils/request'

export const articleApi = {
  getList(page = 1, keyword = ''): Promise<{ list: Article[]; total: number }> {
    const params = `page=${page}&keyword=${encodeURIComponent(keyword)}`
    return get(`/articles?${params}`)
  },

  getDetail(id: number): Promise<Article> {
    return get(`/articles/${id}`)
  },

  getRecommend(date?: string): Promise<Article[]> {
    const params = date ? `?date=${date}` : ''
    return get(`/articles/recommend${params}`)
  },

  create(url: string, title?: string): Promise<Article> {
    return post('/articles', { url, title })
  },

  addToLibrary(articleId: number): Promise<ApiResponse<unknown>> {
    return post('/articles/add-to-library', { articleId })
  },

  delete(id: number): Promise<ApiResponse<unknown>> {
    return del(`/articles/${id}`)
  }
}
