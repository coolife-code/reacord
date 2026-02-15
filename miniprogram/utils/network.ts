class NetworkManager {
  private isOnline: boolean = true
  private listeners: ((online: boolean) => void)[] = []

  constructor() {
    this.init()
  }

  private init() {
    wx.onNetworkStatusChange((res) => {
      const wasOffline = !this.isOnline
      this.isOnline = res.isConnected
      this.notifyListeners()
      
      if (wasOffline && this.isOnline) {
        this.onNetworkRestored()
      }
    })

    wx.getNetworkType({
      success: (res) => {
        this.isOnline = res.networkType !== 'none'
      }
    })
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.isOnline))
  }

  private onNetworkRestored() {
    // 网络恢复时触发同步
    import('./sync').then(({ syncManager }) => {
      if (syncManager.hasPendingSync()) {
        syncManager.syncAll()
      }
    })
  }

  checkOnline(): boolean {
    return this.isOnline
  }

  isOffline(): boolean {
    return !this.isOnline
  }

  onStatusChange(callback: (online: boolean) => void) {
    this.listeners.push(callback)
  }

  offStatusChange(callback: (online: boolean) => void) {
    const index = this.listeners.indexOf(callback)
    if (index >= 0) {
      this.listeners.splice(index, 1)
    }
  }

  async withOfflineFallback<T>(
    onlineAction: () => Promise<T>,
    offlineAction: () => T | null
  ): Promise<T | null> {
    if (this.isOnline) {
      try {
        return await onlineAction()
      } catch {
        return offlineAction()
      }
    }
    return offlineAction()
  }

  showOfflineTip() {
    if (this.isOffline()) {
      wx.showToast({
        title: '当前处于离线模式',
        icon: 'none',
        duration: 2000
      })
    }
  }
}

export const networkManager = new NetworkManager()
