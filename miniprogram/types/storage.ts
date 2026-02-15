export interface StoredArticle {
  id: number
  title: string
  source: string
  content: string
  url: string
  summary?: string
  added_at: string
  saved_at: string
}

export interface StoredWord {
  id: number
  word: string
  phonetic: string
  definition_cn: string
  examples: { en: string; cn: string }[]
  recognize_count: number
  status: 0 | 1
  added_at: string
  last_review: string
  saved_at: string
}

export interface StoredBook {
  id: number
  title: string
  author: string
  cover: string
  content: string
  progress: number
  created_at: string
  saved_at: string
}

export interface CacheItem<T> {
  data: T
  timestamp: number
  expireTime: number
}

export interface SyncRecord {
  type: 'article' | 'word' | 'book'
  action: 'add' | 'update' | 'delete'
  localId: number | string
  data?: unknown
  timestamp: number
  synced: boolean
}

export interface StorageInfo {
  totalSize: number
  articlesSize: number
  wordsSize: number
  booksSize: number
  cacheSize: number
}
