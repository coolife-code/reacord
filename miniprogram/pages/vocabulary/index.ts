import type { UserWord, User } from '../../types'
import { wordApi } from '../../services/word'

interface VocabularyIndexData {
  totalWords: number
  todayReview: number
  masteredWords: number
  recentWords: UserWord[]
}

Page<VocabularyIndexData>({
  data: {
    totalWords: 0,
    todayReview: 0,
    masteredWords: 0,
    recentWords: []
  },

  onLoad() {
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  async loadStats() {
    try {
      const res = await wordApi.getVocabularyList({ page: 1, size: 10 })
      const list = res.list || []
      const total = res.total || 0
      const mastered = list.filter(w => w.status === 1).length
      
      const today = new Date().toDateString()
      const todayReviewed = list.filter(w => 
        new Date(w.last_review).toDateString() === today
      ).length

      this.setData({
        totalWords: total,
        masteredWords: mastered,
        todayReview: todayReviewed,
        recentWords: list.slice(0, 5)
      })
    } catch (e) {
      console.error('加载统计失败', e)
    }
  },

  startReview() {
    wx.navigateTo({ url: '/pages/vocabulary/review' })
  },

  goToGame() {
    wx.navigateTo({ url: '/pages/vocabulary/game' })
  },

  goToList() {
    wx.navigateTo({ url: '/pages/vocabulary/list' })
  },

  onWordTap(e: WechatMiniprogram.CustomEvent<{ word: string }>) {
    wx.navigateTo({ url: `/pages/vocabulary/list?word=${e.detail.word}` })
  }
})
