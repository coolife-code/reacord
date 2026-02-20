import type { Book, ApiResponse } from '../types'
import { get, post, put, del, upload } from '../utils/request'
import { cacheManager, CacheKeys } from '../utils/cache'
import { CacheConfig } from '../utils/config'

export interface ChapterInfo {
  id: number
  title: string
  word_count: number
  char_count: number
}

export interface ContentParagraph {
  id: number
  type: 'text' | 'dialogue' | 'quote' | 'empty'
  content: string
  segments: Array<{
    type: 'word' | 'punctuation' | 'whitespace'
    content: string
    isEnglish: boolean
  }>
}

export interface ContentChunkResponse {
  chunkId: number
  chapterId: number
  chapterTitle: string
  hasMore: boolean
  paragraphs: ContentParagraph[]
}

export interface ReadingProgress {
  chapter_id: number
  paragraph_id: number
  char_offset: number
  percentage: number
}

export interface ImportBookData {
  title?: string
  author?: string
  filePath: string
}

export const ebookService = {
  async getList(forceRefresh = false): Promise<Book[]> {
    const cacheKey = CacheKeys.BOOK_LIST()

    if (!forceRefresh) {
      const cached = cacheManager.get<Book[]>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const result = await get<Book[]>('/books')
    cacheManager.set(cacheKey, result, CacheConfig.BOOK_LIST)
    return result
  },

  async importBook(filePath: string, metadata?: { title?: string; author?: string }): Promise<Book> {
    const result = await upload<Book>('/books/import', filePath, {
      name: 'file',
      formData: metadata || {},
    })
    cacheManager.remove(CacheKeys.BOOK_LIST())
    return result
  },

  async getDetail(id: number, forceRefresh = false): Promise<Book> {
    const cacheKey = CacheKeys.BOOK_DETAIL(id)

    if (!forceRefresh) {
      const cached = cacheManager.get<Book>(cacheKey)
      if (cached) {
        return cached
      }
    }

    const result = await get<Book>(`/books/${id}`)
    cacheManager.set(cacheKey, result, CacheConfig.BOOK_DETAIL)
    return result
  },

  async getChapters(bookId: number): Promise<ChapterInfo[]> {
    const result = await get<{ chapters: ChapterInfo[] }>(`/books/${bookId}/chapters`)
    return result.chapters
  },

  async getContent(
    bookId: number,
    chapterId?: number,
    chunkId?: number
  ): Promise<ContentChunkResponse> {
    const params: Record<string, string> = {}
    if (chapterId !== undefined) {
      params.chapter = chapterId.toString()
    }
    if (chunkId !== undefined) {
      params.chunk = chunkId.toString()
    }

    // 手动构建查询字符串（小程序不支持 URLSearchParams）
    const queryPairs: string[] = []
    if (chapterId !== undefined) {
      queryPairs.push(`chapter=${chapterId}`)
    }
    if (chunkId !== undefined) {
      queryPairs.push(`chunk=${chunkId}`)
    }
    const queryString = queryPairs.length > 0 ? '?' + queryPairs.join('&') : ''

    return await get<ContentChunkResponse>(`/books/${bookId}/content${queryString}`)
  },

  async getProgress(bookId: number): Promise<ReadingProgress> {
    return await get<ReadingProgress>(`/books/${bookId}/progress`)
  },

  async saveProgress(bookId: number, progress: ReadingProgress): Promise<void> {
    await put(`/books/${bookId}/progress`, progress as unknown as Record<string, unknown>)
  },

  async deleteBook(id: number): Promise<ApiResponse<unknown>> {
    const result = await del<ApiResponse<unknown>>(`/books/${id}`)
    cacheManager.remove(CacheKeys.BOOK_LIST())
    cacheManager.remove(CacheKeys.BOOK_DETAIL(id))
    return result
  },
}
