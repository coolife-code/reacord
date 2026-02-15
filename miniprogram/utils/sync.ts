import type { SyncRecord } from '../types/storage'
import { StorageKeys } from './config'
import { localArticleService } from '../services/localArticle'
import { localWordService } from '../services/localWord'
import { localBookService } from '../services/localBook'

class SyncManager {
  private getSyncQueue(): SyncRecord[] {
    try {
      const data = wx.getStorageSync(StorageKeys.SYNC_QUEUE)
      return data ? (data as SyncRecord[]) : []
    } catch {
      return []
    }
  }

  private saveSyncQueue(queue: SyncRecord[]): boolean {
    try {
      wx.setStorageSync(StorageKeys.SYNC_QUEUE, queue)
      return true
    } catch {
      return false
    }
  }

  addRecord(record: Omit<SyncRecord, 'timestamp' | 'synced'>): boolean {
    const queue = this.getSyncQueue()
    const newRecord: SyncRecord = {
      ...record,
      timestamp: Date.now(),
      synced: false
    }
    queue.push(newRecord)
    return this.saveSyncQueue(queue)
  }

  removeRecord(timestamp: number): boolean {
    const queue = this.getSyncQueue()
    const filtered = queue.filter(r => r.timestamp !== timestamp)
    return this.saveSyncQueue(filtered)
  }

  markSynced(timestamp: number): boolean {
    const queue = this.getSyncQueue()
    const record = queue.find(r => r.timestamp === timestamp)
    if (record) {
      record.synced = true
      return this.saveSyncQueue(queue)
    }
    return false
  }

  getPendingRecords(): SyncRecord[] {
    return this.getSyncQueue().filter(r => !r.synced)
  }

  clearSyncedRecords(): boolean {
    const queue = this.getSyncQueue()
    const pending = queue.filter(r => !r.synced)
    return this.saveSyncQueue(pending)
  }

  async syncAll(): Promise<{ success: number; failed: number }> {
    const pending = this.getPendingRecords()
    let success = 0
    let failed = 0

    for (const record of pending) {
      try {
        await this.syncRecord(record)
        this.markSynced(record.timestamp)
        success++
      } catch {
        failed++
      }
    }

    this.clearSyncedRecords()
    return { success, failed }
  }

  private async syncRecord(record: SyncRecord): Promise<void> {
    switch (record.type) {
      case 'article':
        await this.syncArticle(record)
        break
      case 'word':
        await this.syncWord(record)
        break
      case 'book':
        await this.syncBook(record)
        break
    }
  }

  private async syncArticle(record: SyncRecord): Promise<void> {
    const article = localArticleService.getById(record.localId as number)
    if (!article) return
    
    // TODO: 调用后端API同步
    // 目前本地存储作为主要存储，云端同步待后端API支持
  }

  private async syncWord(record: SyncRecord): Promise<void> {
    const word = localWordService.getById(record.localId as number)
    if (!word) return
    
    // TODO: 调用后端API同步
  }

  private async syncBook(record: SyncRecord): Promise<void> {
    const book = localBookService.getById(record.localId as number)
    if (!book) return
    
    // TODO: 调用后端API同步
  }

  hasPendingSync(): boolean {
    return this.getPendingRecords().length > 0
  }

  getPendingCount(): number {
    return this.getPendingRecords().length
  }
}

export const syncManager = new SyncManager()
