import type { Article, ApiResponse, PageQuery } from '../types'
import { get, post, del } from '../utils/request'

export const articleApi = {
  getList(query?: PageQuery): Promise<ApiResponse<Article>> {
    return get('/articles', query as Record<string, unknown>)
  },

  import(url: string, title?: string): Promise<Article> {
    return post('/articles', { url, title })
  },

  getDetail(id: number): Promise<Article> {
    return get(`/articles/${id}`)
  },

  delete(id: number): Promise<ApiResponse<unknown>> {
    return del(`/articles/${id}`)
  }
}
