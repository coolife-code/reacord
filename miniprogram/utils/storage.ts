import type { StoredArticle, StoredWord, StoredBook, StorageInfo } from '../types/storage'
import { StorageKeys } from './config'

class StorageManager {
  get<T>(key: string): T | null {
    try {
      const data = wx.getStorageSync(key)
      return data ? (data as T) : null
    } catch {
      return null
    }
  }

  set<T>(key: string, value: T): boolean {
    try {
      wx.setStorageSync(key, value)
      return true
    } catch {
      return false
    }
  }

  remove(key: string): boolean {
    try {
      wx.removeStorageSync(key)
      return true
    } catch {
      return false
    }
  }

  clear(): boolean {
    try {
      wx.clearStorageSync()
      return true
    } catch {
      return false
    }
  }

  getAllArticles(): StoredArticle[] {
    return this.get<StoredArticle[]>(StorageKeys.ARTICLES) || []
  }

  saveArticle(article: StoredArticle): boolean {
    const articles = this.getAllArticles()
    const index = articles.findIndex(a => a.id === article.id)
    if (index >= 0) {
      articles[index] = article
    } else {
      articles.unshift(article)
    }
    return this.set(StorageKeys.ARTICLES, articles)
  }

  removeArticle(id: number): boolean {
    const articles = this.getAllArticles()
    const filtered = articles.filter(a => a.id !== id)
    return this.set(StorageKeys.ARTICLES, filtered)
  }

  getArticleById(id: number): StoredArticle | null {
    const articles = this.getAllArticles()
    return articles.find(a => a.id === id) || null
  }

  getAllWords(): StoredWord[] {
    return this.get<StoredWord[]>(StorageKeys.WORDS) || []
  }

  saveWord(word: StoredWord): boolean {
    const words = this.getAllWords()
    const index = words.findIndex(w => w.id === word.id)
    if (index >= 0) {
      words[index] = word
    } else {
      words.unshift(word)
    }
    return this.set(StorageKeys.WORDS, words)
  }

  removeWord(id: number): boolean {
    const words = this.getAllWords()
    const filtered = words.filter(w => w.id !== id)
    return this.set(StorageKeys.WORDS, filtered)
  }

  getWordById(id: number): StoredWord | null {
    const words = this.getAllWords()
    return words.find(w => w.id === id) || null
  }

  getWordByWord(word: string): StoredWord | null {
    const words = this.getAllWords()
    return words.find(w => w.word === word) || null
  }

  getAllBooks(): StoredBook[] {
    return this.get<StoredBook[]>(StorageKeys.BOOKS) || []
  }

  saveBook(book: StoredBook): boolean {
    const books = this.getAllBooks()
    const index = books.findIndex(b => b.id === book.id)
    if (index >= 0) {
      books[index] = book
    } else {
      books.unshift(book)
    }
    return this.set(StorageKeys.BOOKS, books)
  }

  removeBook(id: number): boolean {
    const books = this.getAllBooks()
    const filtered = books.filter(b => b.id !== id)
    return this.set(StorageKeys.BOOKS, filtered)
  }

  getBookById(id: number): StoredBook | null {
    const books = this.getAllBooks()
    return books.find(b => b.id === id) || null
  }

  updateBookProgress(id: number, progress: number): boolean {
    const books = this.getAllBooks()
    const index = books.findIndex(b => b.id === id)
    if (index >= 0) {
      books[index].progress = progress
      return this.set(StorageKeys.BOOKS, books)
    }
    return false
  }

  getStorageSize(key: string): number {
    try {
      const res = wx.getStorageInfoSync()
      const data = wx.getStorageSync(key)
      if (data) {
        return JSON.stringify(data).length
      }
      return 0
    } catch {
      return 0
    }
  }

  getStorageInfo(): StorageInfo {
    const articlesSize = this.getStorageSize(StorageKeys.ARTICLES)
    const wordsSize = this.getStorageSize(StorageKeys.WORDS)
    const booksSize = this.getStorageSize(StorageKeys.BOOKS)
    
    let cacheSize = 0
    try {
      const res = wx.getStorageInfoSync()
      res.keys.forEach(key => {
        if (key.startsWith('cache_')) {
          cacheSize += this.getStorageSize(key)
        }
      })
    } catch {}

    return {
      totalSize: articlesSize + wordsSize + booksSize + cacheSize,
      articlesSize,
      wordsSize,
      booksSize,
      cacheSize
    }
  }

  clearCache(): boolean {
    try {
      const res = wx.getStorageInfoSync()
      res.keys.forEach(key => {
        if (key.startsWith('cache_')) {
          wx.removeStorageSync(key)
        }
      })
      return true
    } catch {
      return false
    }
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) {
      return `${bytes} B`
    } else if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`
    } else {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    }
  }
}

export const storageManager = new StorageManager()
