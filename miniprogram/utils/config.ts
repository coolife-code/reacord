export const AppConfig = {
  baseUrl: 'http://82.157.37.49:3000/api'
}

export const ColorConfig = {
  primary: '#1E3A5F',
  background: '#FAF8F5',
  accent: '#C9A227',
  textPrimary: '#333333',
  textSecondary: '#666666',
  border: '#E8E4E0',
  selectedBg: '#E8F0F8',
  highlightColors: [
    '#E74C3C', '#E67E22', '#F1C40F', '#27AE60',
    '#3498DB', '#9B59B6', '#1ABC9C', '#E91E63'
  ]
}

export const SpacingConfig = {
  pageMargin: 16,
  cardGap: 12,
  elementGap: 8
}

export const FontSizeConfig = {
  title: 20,
  subtitle: 16,
  body: 14,
  auxiliary: 12
}

export const RadiusConfig = {
  card: 8,
  buttonCapsule: 20,
  buttonRect: 4,
  popup: 12
}

export const StorageKeys = {
  ARTICLES: 'local_articles',
  WORDS: 'local_words',
  BOOKS: 'local_books',
  CACHE_PREFIX: 'cache_',
  SYNC_QUEUE: 'sync_queue',
  BOOK_PROGRESS: 'book_progress'
} as const

export const CacheConfig = {
  ARTICLE_LIST: 5 * 60 * 1000,
  ARTICLE_DETAIL: 30 * 60 * 1000,
  WORD_LIST: 10 * 60 * 1000,
  WORD_DETAIL: 30 * 60 * 1000,
  BOOK_LIST: 10 * 60 * 1000,
  BOOK_DETAIL: 60 * 60 * 1000,
  RECOMMEND: 5 * 60 * 1000
} as const

export const StorageLimit = {
  MAX_CACHE_SIZE: 10 * 1024 * 1024,
  MAX_ARTICLES: 100,
  MAX_WORDS: 1000,
  MAX_BOOKS: 50
} as const
