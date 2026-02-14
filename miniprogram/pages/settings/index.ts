import type { User } from '../../types'
import { authApi } from '../../services/auth'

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
}

Page<SettingsData>({
  data: {
    userInfo: {},
    dailyGoal: 20,
    reminderEnabled: false,
    reminderTime: '09:00'
  },

  onLoad() {
    this.loadSettings()
  },

  onShow() {
    if (app.globalData.userInfo) {
      this.setData({ userInfo: app.globalData.userInfo })
    }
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

  async login() {
    try {
      const { code } = await wx.login()
      const res = await authApi.login(code)
      if (res.data?.token) {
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
      content: '确定要清除所有缓存数据吗？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync()
          wx.showToast({ title: '已清除', icon: 'success' })
          this.loadSettings()
        }
      }
    })
  },

  showAbout() {
    wx.showModal({
      title: '关于 Reacord',
      content: 'Reacord 是一款英语阅读学习小程序，帮助用户通过阅读文章、学习单词来提升英语水平。\n\n版本: 1.0.0',
      showCancel: false
    })
  }
})
