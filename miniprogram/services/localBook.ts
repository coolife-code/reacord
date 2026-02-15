import type { StoredBook } from '../types/storage'
import type { Book } from '../types'
import { storageManager } from '../utils/storage'

class LocalBookService {
  getAll(): StoredBook[] {
    return storageManager.getAllBooks()
  }

  getById(id: number): StoredBook | null {
    return storageManager.getBookById(id)
  }

  save(book: Book): boolean {
    const storedBook: StoredBook = {
      id: book.id,
      title: book.title,
      author: book.author,
      cover: book.cover,
      content: book.content,
      progress: book.progress,
      created_at: book.created_at,
      saved_at: new Date().toISOString()
    }
    return storageManager.saveBook(storedBook)
  }

  remove(id: number): boolean {
    return storageManager.removeBook(id)
  }

  updateProgress(id: number, progress: number): boolean {
    return storageManager.updateBookProgress(id, progress)
  }

  isSaved(id: number): boolean {
    return this.getById(id) !== null
  }

  count(): number {
    return this.getAll().length
  }

  getRecentBooks(limit: number = 5): StoredBook[] {
    const books = this.getAll()
    return books
      .sort((a, b) => new Date(b.saved_at).getTime() - new Date(a.saved_at).getTime())
      .slice(0, limit)
  }

  getReadingBooks(): StoredBook[] {
    const books = this.getAll()
    return books.filter(b => b.progress > 0 && b.progress < 100)
  }
}

export const localBookService = new LocalBookService()
