import type { WordMemoryCard } from '../types'
import { get, post } from '../utils/request'

interface WordMemoryResponse {
  success: boolean
  data: WordMemoryCard
}

function normalizeError(error: unknown): never {
  const message = error instanceof Error ? error.message : '请求失败'
  if (message.includes('404')) {
    throw new Error('助记卡接口未就绪，请重启后端服务')
  }
  throw new Error(message)
}

export const aiMemoryApi = {
  async getWordMemory(word: string): Promise<WordMemoryCard> {
    try {
      const result = await get<WordMemoryResponse>(`/word-memories/${word}`)
      return result.data
    } catch (error) {
      normalizeError(error)
    }
  },

  async createWordMemory(word: string, forceRegenerate = false): Promise<WordMemoryCard> {
    try {
      const result = await post<WordMemoryResponse>('/word-memories/generate', {
        word,
        forceRegenerate
      }, 120000)
      return result.data
    } catch (error) {
      normalizeError(error)
    }
  }
}
