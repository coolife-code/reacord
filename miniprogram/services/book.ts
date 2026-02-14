import type { Book, ApiResponse } from '../types'
import { get, post, del } from '../utils/request'

export const bookApi = {
  getList(): Promise<Book[]> {
    return get('/books')
  },

  import(formData: { title: string; file: unknown }): Promise<Book> {
    return post('/books', formData as unknown as Record<string, unknown>)
  },

  getDetail(id: number): Promise<Book> {
    return get(`/books/${id}`)
  },

  delete(id: number): Promise<ApiResponse<unknown>> {
    return del(`/books/${id}`)
  }
}
