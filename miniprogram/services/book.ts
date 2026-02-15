import type { Book, ApiResponse } from '../types'
import { get, post, del } from '../utils/request'
import { cacheManager, CacheKeys } from '../utils/cache'
import { CacheConfig } from '../utils/config'
import { localBookService } from './localBook'

export const bookApi = {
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

  async import(formData: { title: string; file: unknown }): Promise<Book> {
    const result = await post<Book>('/books', formData as unknown as Record<string, unknown>)
    cacheManager.remove(CacheKeys.BOOK_LIST())
    return result
  },

  async getDetail(id: number, forceRefresh = false): Promise<Book> {
    const cacheKey = CacheKeys.BOOK_DETAIL(id)
    
    const localBook = localBookService.getById(id)
    if (localBook && !forceRefresh) {
      return {
        id: localBook.id,
        user_id: 0,
        title: localBook.title,
        author: localBook.author,
        cover: localBook.cover,
        content: localBook.content,
        progress: localBook.progress,
        created_at: localBook.created_at
      }
    }
    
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

  async delete(id: number): Promise<ApiResponse<unknown>> {
    const result = await del<ApiResponse<unknown>>(`/books/${id}`)
    cacheManager.remove(CacheKeys.BOOK_LIST())
    cacheManager.remove(CacheKeys.BOOK_DETAIL(id))
    localBookService.remove(id)
    return result
  },

  saveBookToLocal(book: Book): boolean {
    return localBookService.save(book)
  },

  removeBookFromLocal(id: number): boolean {
    return localBookService.remove(id)
  },

  updateLocalBookProgress(id: number, progress: number): boolean {
    return localBookService.updateProgress(id, progress)
  },

  getLocalBook(id: number) {
    return localBookService.getById(id)
  },

  getAllLocalBooks() {
    return localBookService.getAll()
  },

  isBookSavedLocally(id: number): boolean {
    return localBookService.isSaved(id)
  }
}
