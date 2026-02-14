import type { ApiResponse } from '../types'
import { post } from '../utils/request'

export const translateApi = {
  translateSentence(text: string): Promise<ApiResponse<{ translation: string }>> {
    return post('/translate', { text })
  }
}
