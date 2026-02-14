import type { Word } from '../types'
import { get } from '../utils/request'

export const gameApi = {
  getGameWords(type: 'vocabulary' | 'cet4' | 'cet6', count?: number): Promise<Word[]> {
    return get('/game/words', { type, count: count || 8 })
  }
}
