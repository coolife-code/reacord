import type { Word, UserWord, ReviewWord, ApiResponse, PageQuery } from '../types'
import { get, post, put } from '../utils/request'

export const wordApi = {
  getWord(word: string): Promise<Word> {
    return get(`/words/${word}`)
  },

  // 别名，用于获取单词详情
  getWordDetail(word: string): Promise<Word> {
    return get(`/words/${word}`)
  },

  addToVocabulary(wordId: number): Promise<ApiResponse<unknown>> {
    return post('/user-words', { word_id: wordId })
  },

  getVocabularyList(query?: PageQuery): Promise<ApiResponse<UserWord>> {
    return get('/user-words', query as Record<string, unknown>)
  },

  updateRecognizeCount(id: number, recognizeCount: number): Promise<ApiResponse<unknown>> {
    return put(`/user-words/${id}`, { recognize_count: recognizeCount })
  },

  getReviewWords(): Promise<ReviewWord[]> {
    return get('/user-words/review')
  }
}
