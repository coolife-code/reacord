import type { User } from './types'

interface IAppOption {
  globalData: {
    userInfo?: User
    token?: string
    userWords: Set<string>
  }
  checkLogin(): Promise<boolean>
  login(): Promise<boolean>
  getUserWords(): Promise<void>
}

App<IAppOption>({
  globalData: {
    userInfo: undefined,
    token: undefined,
    userWords: new Set()
  },

  onLaunch() {
    this.checkLogin()
  },

  async checkLogin(): Promise<boolean> {
    const token = wx.getStorageSync('token')
    if (token) {
      this.globalData.token = token
      await this.getUserWords()
      return true
    }
    return this.login()
  },

  async login(): Promise<boolean> {
    try {
      const { code } = await wx.login()
      const { authApi } = require('./services/auth')
      const res = await authApi.login(code)
      
      if (res.data && res.data.token) {
        wx.setStorageSync('token', res.data.token)
        this.globalData.token = res.data.token
        this.globalData.userInfo = res.data.user
        await this.getUserWords()
        return true
      }
      return false
    } catch (e) {
      console.error('登录失败', e)
      return false
    }
  },

  async getUserWords(): Promise<void> {
    try {
      const { wordApi } = require('./services/word')
      const res = await wordApi.getVocabularyList({ page: 1, size: 1000 })
      if (res.list) {
        this.globalData.userWords = new Set(res.list.map((w: any) => w.word.toLowerCase()))
      }
    } catch (e) {
      console.error('获取用户单词本失败', e)
    }
  }
})
