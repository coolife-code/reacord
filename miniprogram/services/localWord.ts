import type { StoredWord } from '../types/storage'
import type { Word, UserWord } from '../types'
import { storageManager } from '../utils/storage'

class LocalWordService {
  getAll(): StoredWord[] {
    return storageManager.getAllWords()
  }

  getById(id: number): StoredWord | null {
    return storageManager.getWordById(id)
  }

  getByWord(word: string): StoredWord | null {
    return storageManager.getWordByWord(word)
  }

  save(word: Word): boolean {
    const existingWord = this.getByWord(word.word)
    
    const storedWord: StoredWord = {
      id: (existingWord && existingWord.id) || Date.now(),
      word: word.word,
      phonetic: word.phonetic,
      definition_cn: word.translation.join('; '),
      examples: word.examples,
      recognize_count: (existingWord && existingWord.recognize_count) || 0,
      status: (existingWord && existingWord.status) || 0,
      added_at: (existingWord && existingWord.added_at) || new Date().toISOString(),
      last_review: (existingWord && existingWord.last_review) || '',
      saved_at: new Date().toISOString()
    }
    return storageManager.saveWord(storedWord)
  }

  saveFromUserWord(userWord: UserWord, examples?: { en: string; cn: string }[]): boolean {
    const storedWord: StoredWord = {
      id: userWord.id,
      word: userWord.word,
      phonetic: userWord.phonetic,
      definition_cn: userWord.definition_cn,
      examples: examples || [],
      recognize_count: userWord.recognize_count,
      status: userWord.status,
      added_at: userWord.added_at,
      last_review: userWord.last_review,
      saved_at: new Date().toISOString()
    }
    return storageManager.saveWord(storedWord)
  }

  remove(id: number): boolean {
    return storageManager.removeWord(id)
  }

  updateProgress(id: number, recognizeCount: number): boolean {
    const word = this.getById(id)
    if (!word) return false
    
    word.recognize_count = recognizeCount
    word.last_review = new Date().toISOString()
    return storageManager.saveWord(word)
  }

  isSaved(id: number): boolean {
    return this.getById(id) !== null
  }

  isWordSaved(word: string): boolean {
    return this.getByWord(word) !== null
  }

  getReviewWords(): StoredWord[] {
    const words = this.getAll()
    return words.filter(w => w.status === 0)
  }

  count(): number {
    return this.getAll().length
  }
}

export const localWordService = new LocalWordService()
