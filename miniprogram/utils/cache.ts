import type { CacheItem } from '../types/storage'
import { StorageKeys, CacheConfig } from './config'

class CacheManager {
  private getCacheKey(key: string): string {
    return `${StorageKeys.CACHE_PREFIX}${key}`
  }

  get<T>(key: string): T | null {
    try {
      const cacheKey = this.getCacheKey(key)
      const item = wx.getStorageSync(cacheKey) as CacheItem<T> | null
      if (!item) return null

      const now = Date.now()
      if (now > item.expireTime) {
        wx.removeStorageSync(cacheKey)
        return null
      }

      return item.data
    } catch {
      return null
    }
  }

  set<T>(key: string, data: T, expireTime: number): boolean {
    try {
      const cacheKey = this.getCacheKey(key)
      const item: CacheItem<T> = {
        data,
        timestamp: Date.now(),
        expireTime: Date.now() + expireTime
      }
      wx.setStorageSync(cacheKey, item)
      return true
    } catch {
      return false
    }
  }

  remove(key: string): boolean {
    try {
      const cacheKey = this.getCacheKey(key)
      wx.removeStorageSync(cacheKey)
      return true
    } catch {
      return false
    }
  }

  clear(): boolean {
    try {
      const res = wx.getStorageInfoSync()
      res.keys.forEach(key => {
        if (key.startsWith(StorageKeys.CACHE_PREFIX)) {
          wx.removeStorageSync(key)
        }
      })
      return true
    } catch {
      return false
    }
  }

  getOrFetch<T>(
    key: string,
    expireTime: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const cached = this.get<T>(key)
      if (cached !== null) {
        resolve(cached)
        return
      }

      fetcher()
        .then(data => {
          this.set(key, data, expireTime)
          resolve(data)
        })
        .catch(err => {
          reject(err)
        })
    })
  }

  async getOrFetchWithFallback<T>(
    key: string,
    expireTime: number,
    fetcher: () => Promise<T>
  ): Promise<{ data: T; fromCache: boolean; isStale: boolean }> {
    const cached = this.get<T>(key)
    
    try {
      const data = await fetcher()
      this.set(key, data, expireTime)
      return { data, fromCache: false, isStale: false }
    } catch (error) {
      if (cached !== null) {
        return { data: cached, fromCache: true, isStale: false }
      }

      const staleData = this.getStale<T>(key)
      if (staleData !== null) {
        return { data: staleData, fromCache: true, isStale: true }
      }

      throw error
    }
  }

  private getStale<T>(key: string): T | null {
    try {
      const cacheKey = this.getCacheKey(key)
      const item = wx.getStorageSync(cacheKey) as CacheItem<T> | null
      if (!item) return null
      return item.data
    } catch {
      return null
    }
  }

  clearByKeyPattern(pattern: string): boolean {
    try {
      const res = wx.getStorageInfoSync()
      const regex = new RegExp(pattern)
      res.keys.forEach(key => {
        if (key.startsWith(StorageKeys.CACHE_PREFIX)) {
          const cacheKey = key.replace(StorageKeys.CACHE_PREFIX, '')
          if (regex.test(cacheKey)) {
            wx.removeStorageSync(key)
          }
        }
      })
      return true
    } catch {
      return false
    }
  }
}

export const cacheManager = new CacheManager()

export const CacheKeys = {
  ARTICLE_LIST: (page: number, keyword: string) => `article_list_${page}_${keyword}`,
  ARTICLE_DETAIL: (id: number) => `article_detail_${id}`,
  WORD_LIST: (page: number) => `word_list_${page}`,
  WORD_DETAIL: (word: string) => `word_detail_${word}`,
  BOOK_LIST: () => 'book_list',
  BOOK_DETAIL: (id: number) => `book_detail_${id}`,
  RECOMMEND: (date?: string) => `recommend_${date || 'today'}`
}
