import type { Word, UserWord, ReviewWord, ApiResponse, PageQuery } from '../types'
import { get, post, put } from '../utils/request'
import { cacheManager, CacheKeys } from '../utils/cache'
import { CacheConfig } from '../utils/config'
import { localWordService } from './localWord'

export const wordApi = {
  async getWord(word: string, forceRefresh = false): Promise<Word> {
    const cacheKey = CacheKeys.WORD_DETAIL(word)
    
    const localWord = localWordService.getByWord(word)
    if (localWord && !forceRefresh) {
      return {
        id: localWord.id,
        word: localWord.word,
        phonetic: localWord.phonetic,
        audio_url: '',
        definition: [{ partOfSpeech: '', definitions: [] }],
        examples: localWord.examples,
        translation: localWord.definition_cn.split('; ')
      }
    }
    
    if (!forceRefresh) {
      const cached = cacheManager.get<Word>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const result = await get<Word>(`/words/${word}`)
    cacheManager.set(cacheKey, result, CacheConfig.WORD_DETAIL)
    return result
  },

  getWordDetail(word: string, forceRefresh = false): Promise<Word> {
    return this.getWord(word, forceRefresh)
  },

  async addToVocabulary(wordId: number): Promise<ApiResponse<unknown>> {
    const result = await post<ApiResponse<unknown>>('/user-words', { word_id: wordId })
    cacheManager.clearByKeyPattern('word_list')
    return result
  },

  async getVocabularyList(query?: PageQuery, forceRefresh = false): Promise<ApiResponse<UserWord>> {
    const page = (query && query.page) || 1
    const cacheKey = CacheKeys.WORD_LIST(page)
    
    if (!forceRefresh) {
      const cached = cacheManager.get<ApiResponse<UserWord>>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const result = await get<ApiResponse<UserWord>>('/user-words', query as Record<string, unknown>)
    cacheManager.set(cacheKey, result, CacheConfig.WORD_LIST)
    return result
  },

  async updateRecognizeCount(id: number, recognizeCount: number): Promise<ApiResponse<unknown>> {
    const result = await put<ApiResponse<unknown>>(`/user-words/${id}`, { recognize_count: recognizeCount })
    cacheManager.clearByKeyPattern('word_list')
    localWordService.updateProgress(id, recognizeCount)
    return result
  },

  async getReviewWords(forceRefresh = false): Promise<ReviewWord[]> {
    if (!forceRefresh) {
      const localWords = localWordService.getReviewWords()
      if (localWords.length > 0) {
        return localWords.map(w => ({
          id: w.id,
          word: w.word,
          phonetic: w.phonetic,
          definition: w.definition_cn,
          examples: w.examples
        }))
      }
    }

    const result = await get<ReviewWord[]>('/user-words/review')
    return result
  },

  saveWordToLocal(word: Word): boolean {
    return localWordService.save(word)
  },

  saveUserWordToLocal(userWord: UserWord, examples?: { en: string; cn: string }[]): boolean {
    return localWordService.saveFromUserWord(userWord, examples)
  },

  removeWordFromLocal(id: number): boolean {
    return localWordService.remove(id)
  },

  getLocalWord(id: number) {
    return localWordService.getById(id)
  },

  getLocalWordByWord(word: string) {
    return localWordService.getByWord(word)
  },

  getAllLocalWords() {
    return localWordService.getAll()
  },

  isWordSavedLocally(word: string): boolean {
    return localWordService.isWordSaved(word)
  }
}
