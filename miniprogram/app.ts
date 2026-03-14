import type { User } from './types'

interface IAppOption {
  globalData: {
    userInfo?: User
    token?: string
    userWords: Set<string>
  }
  getUserWords(): Promise<void>
}

App<IAppOption>({
  globalData: {
    userInfo: undefined,
    token: undefined,
    userWords: new Set()
  },

  onLaunch() {
    // 登录逻辑现在在 request.ts 中自动处理
    // 这里只需要加载用户单词本
    this.getUserWords()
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
