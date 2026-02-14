import type { Book } from '../types'
import { get, post } from '../utils/request'

export const bookApi = {
  getList(): Promise<Book[]> {
    return get('/books')
  },

  import(formData: { title: string; file: unknown }): Promise<Book> {
    return post('/books', formData as unknown as Record<string, unknown>)
  },

  getDetail(id: number): Promise<Book> {
    return get(`/books/${id}`)
  }
}
