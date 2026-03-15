import type { User } from '../../types'
import type { StorageInfo } from '../../types/storage'
import { authApi } from '../../services/auth'
import { userApi } from '../../services/user'
import { inviteCodeApi } from '../../services/inviteCode'
import { storageManager } from '../../utils/storage'
import { cacheManager } from '../../utils/cache'

interface IAppOption {
  globalData: {
    userInfo?: User
    token?: string
    userWords: Set<string>
  }
}

const app = getApp<IAppOption>()

interface SettingsData {
  userInfo: Partial<User>
  dailyGoal: number
  reminderEnabled: boolean
  reminderTime: string
  storageInfo: StorageInfo
  articleCount: number
  wordCount: number
  bookCount: number
}

Page<SettingsData>({
  data: {
    userInfo: {},
    dailyGoal: 20,
    reminderEnabled: false,
    reminderTime: '09:00',
    storageInfo: {
      totalSize: 0,
      articlesSize: 0,
      wordsSize: 0,
      booksSize: 0,
      cacheSize: 0
    },
    articleCount: 0,
    wordCount: 0,
    bookCount: 0
  },

  onLoad() {
    this.loadSettings()
    this.loadStorageInfo()
  },

  onShow() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo })
    }
    this.loadStorageInfo()
  },

  loadSettings() {
    const dailyGoal = wx.getStorageSync('dailyGoal') || 20
    const reminderEnabled = wx.getStorageSync('reminderEnabled') || false
    const reminderTime = wx.getStorageSync('reminderTime') || '09:00'
    
    this.setData({
      dailyGoal,
      reminderEnabled,
      reminderTime
    })
  },

  async loadStorageInfo() {
    const storageInfo = storageManager.getStorageInfo()

    // 从后端获取用户统计数据
    try {
      const token = wx.getStorageSync('token')
      if (token) {
        const stats = await userApi.getStats()
        this.setData({
          storageInfo,
          articleCount: stats.article_count,
          wordCount: stats.word_count,
          bookCount: stats.book_count
        })
      } else {
        // 未登录时显示本地数据
        this.setData({
          storageInfo,
          articleCount: 0,
          wordCount: 0,
          bookCount: 0
        })
      }
    } catch (e) {
      console.error('获取用户统计失败', e)
      this.setData({
        storageInfo,
        articleCount: 0,
        wordCount: 0,
        bookCount: 0
      })
    }
  },

  async login() {
    try {
      const { code } = await wx.login()
      const res = await authApi.login(code)
      if (res.data && res.data.token) {
        wx.setStorageSync('token', res.data.token)
        app.globalData.token = res.data.token
        if (res.data.user) {
          app.globalData.userInfo = res.data.user
          this.setData({ userInfo: res.data.user })
        }
        wx.showToast({ title: '登录成功', icon: 'success' })
      }
    } catch (e) {
      wx.showToast({ title: '登录失败', icon: 'error' })
    }
  },

  setDailyGoal() {
    wx.showActionSheet({
      itemList: ['10个', '20个', '30个', '50个'],
      success: (res) => {
        const goals = [10, 20, 30, 50]
        const goal = goals[res.tapIndex]
        wx.setStorageSync('dailyGoal', goal)
        this.setData({ dailyGoal: goal })
      }
    })
  },

  toggleReminder(e: WechatMiniprogram.SwitchChange) {
    const enabled = e.detail.value
    wx.setStorageSync('reminderEnabled', enabled)
    this.setData({ reminderEnabled: enabled })
    
    if (enabled) {
      this.requestNotificationPermission()
    }
  },

  requestNotificationPermission() {
    wx.requestSubscribeMessage({
      tmplIds: ['template_id_here'],
      success: (res) => {
        console.log('订阅消息成功', res)
      },
      fail: (err) => {
        console.error('订阅消息失败', err)
      }
    })
  },

  setReminderTime(e: WechatMiniprogram.PickerChange) {
    const time = e.detail.value as string
    wx.setStorageSync('reminderTime', time)
    this.setData({ reminderTime: time })
  },

  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有缓存数据吗？本地保存的数据不会被删除。',
      success: (res) => {
        if (res.confirm) {
          cacheManager.clear()
          wx.showToast({ title: '缓存已清除', icon: 'success' })
          this.loadStorageInfo()
        }
      }
    })
  },

  clearAllData() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有本地数据吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          storageManager.clear()
          wx.showToast({ title: '数据已清除', icon: 'success' })
          this.loadStorageInfo()
        }
      }
    })
  },

  manageArticles() {
    wx.showActionSheet({
      itemList: [`查看已保存文章 (${this.data.articleCount})`, '清空所有文章'],
      success: (res) => {
        if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认清空',
            content: `确定要清空所有 ${this.data.articleCount} 篇已保存的文章吗？`,
            success: (modalRes) => {
              if (modalRes.confirm) {
                storageManager.remove('local_articles')
                wx.showToast({ title: '已清空', icon: 'success' })
                this.loadStorageInfo()
              }
            }
          })
        }
      }
    })
  },

  manageWords() {
    wx.showActionSheet({
      itemList: [`查看已保存单词 (${this.data.wordCount})`, '清空所有单词'],
      success: (res) => {
        if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认清空',
            content: `确定要清空所有 ${this.data.wordCount} 个已保存的单词吗？`,
            success: (modalRes) => {
              if (modalRes.confirm) {
                storageManager.remove('local_words')
                wx.showToast({ title: '已清空', icon: 'success' })
                this.loadStorageInfo()
              }
            }
          })
        }
      }
    })
  },

  manageBooks() {
    wx.showActionSheet({
      itemList: [`查看已保存书籍 (${this.data.bookCount})`, '清空所有书籍'],
      success: (res) => {
        if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认清空',
            content: `确定要清空所有 ${this.data.bookCount} 本已保存的书籍吗？`,
            success: (modalRes) => {
              if (modalRes.confirm) {
                storageManager.remove('local_books')
                wx.showToast({ title: '已清空', icon: 'success' })
                this.loadStorageInfo()
              }
            }
          })
        }
      }
    })
  },

  formatSize(bytes: number): string {
    return storageManager.formatSize(bytes)
  },

  showAbout() {
    wx.showModal({
      title: '关于 Reacord',
      content: 'Reacord 是一款英语阅读学习小程序，帮助用户通过阅读文章、学习单词来提升英语水平。\n\n版本: 1.0.0',
      showCancel: false
    })
  },

  // 输入邀请码
  enterInviteCode() {
    const token = wx.getStorageSync('token')
    if (!token) {
      wx.showToast({ title: '请先登录', icon: 'error' })
      return
    }

    wx.showModal({
      title: '输入邀请码',
      editable: true,
      placeholderText: '请输入8位邀请码',
      success: async (res) => {
        if (res.confirm && res.content) {
          const code = res.content.trim().toUpperCase()
          
          if (code.length !== 8) {
            wx.showToast({ title: '邀请码格式错误', icon: 'error' })
            return
          }

          wx.showLoading({ title: '验证中...' })
          
          try {
            const result = await inviteCodeApi.verifyInviteCode(code)
            
            if (result.success && result.data) {
              // 更新本地用户信息
              const userInfo = app.globalData.userInfo
              if (userInfo) {
                userInfo.role = result.data.role
                userInfo.tutor_expired_at = result.data.tutorExpiredAt
                app.globalData.userInfo = userInfo
                this.setData({ userInfo })
              }
              
              wx.showToast({ 
                title: result.message || '升级成功', 
                icon: 'success',
                duration: 2000
              })
            } else {
              wx.showToast({ 
                title: result.message || '邀请码无效', 
                icon: 'error'
              })
            }
          } catch (error: any) {
            console.error('使用邀请码失败:', error)
            wx.showToast({ 
              title: error?.message || '验证失败', 
              icon: 'error'
            })
          } finally {
            wx.hideLoading()
          }
        }
      }
    })
  },

  // 获取角色显示文本
  getRoleText(role?: string): string {
    if (role === 'tutor') {
      return '阅读导师'
    }
    return '阅读者'
  },

  // 检查是否即将过期（7天内）
  isExpiringSoon(): boolean {
    const { userInfo } = this.data
    if (userInfo.role !== 'tutor' || !userInfo.tutor_expired_at) {
      return false
    }
    
    const expiredAt = new Date(userInfo.tutor_expired_at)
    const now = new Date()
    const diffDays = Math.ceil((expiredAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    return diffDays <= 7 && diffDays > 0
  }
})
