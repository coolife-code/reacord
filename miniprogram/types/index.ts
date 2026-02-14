export interface User {
  id: number
  openid: string
  nickname: string
  avatar: string
  created_at: string
}

export interface Word {
  id: number
  word: string
  phonetic: string
  audio_url: string
  definition: WordDefinition[]
  examples: WordExample[]
  translation: string[]
}

export interface WordDefinition {
  partOfSpeech: string
  definitions: string[]
}

export interface WordExample {
  en: string
  cn: string
}

export interface UserWord {
  id: number
  user_id: number
  word_id: number
  word: string
  phonetic: string
  definition_cn: string
  recognize_count: number
  status: 0 | 1
  added_at: string
  last_review: string
}

export interface Article {
  id: number
  user_id: number
  title: string
  source: string
  content: string
  url: string
  created_at: string
}

export interface Book {
  id: number
  user_id: number
  title: string
  author: string
  cover: string
  content: string
  progress: number
  created_at: string
}

export interface Recommendation {
  id: number
  date: string
  title: string
  summary: string
  source: string
  url: string
  created_at: string
}

export interface ApiResponse<T> {
  data?: T
  list?: T[]
  total?: number
  success?: boolean
  message?: string
}

export interface PageQuery {
  page?: number
  size?: number
  keyword?: string
}

export interface GameCard {
  id: number
  type: 'word' | 'meaning'
  content: string
  wordId: number
  matched: boolean
  flipped: boolean
}

export interface ReviewWord {
  id: number
  word: string
  phonetic: string
  definition: string
  examples: WordExample[]
}

declare const AppConfig: {
  baseUrl: string
}

export {}
