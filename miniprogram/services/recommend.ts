import type { Recommendation } from '../types'
import { get } from '../utils/request'

export const recommendApi = {
  getDailyRecommend(date?: string): Promise<Recommendation[]> {
    return get('/recommendations', date ? { date } : undefined)
  }
}
