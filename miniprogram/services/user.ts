import { get } from '../utils/request'

export interface UserStats {
  article_count: number
  word_count: number
  book_count: number
}

export const userApi = {
  // 获取用户统计数据
  getStats(): Promise<UserStats> {
    return get('/user/stats')
  }
}
