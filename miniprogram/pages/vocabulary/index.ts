import type { UserWord, User, Word } from '../../types'
import { wordApi } from '../../services/word'

interface VocabularyIndexData {
  totalWords: number
  todayReview: number
  masteredWords: number
  recentWords: UserWord[]
  showWordPopup: boolean
  currentWord: Word
  isInVocabulary: boolean
}

Page<VocabularyIndexData>({
  data: {
    totalWords: 0,
    todayReview: 0,
    masteredWords: 0,
    recentWords: [],
    showWordPopup: false,
    currentWord: {
      id: 0,
      word: '',
      phonetic: '',
      audio_url: '',
      definition: [],
      examples: [],
      translation: []
    },
    isInVocabulary: true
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

  async onWordTap(e: WechatMiniprogram.CustomEvent) {
    // 从 WordCard 组件的事件中获取单词
    const wordText = e.detail && e.detail.word
    
    if (!wordText || typeof wordText !== 'string') {
      console.log('无法获取单词，跳过')
      return
    }

    console.log('点击单词:', wordText)

    try {
      const word = await wordApi.getWordDetail(wordText)
      console.log('获取单词详情成功:', word)
      
      // 先关闭再打开，确保状态更新
      this.setData({ showWordPopup: false }, () => {
        this.setData({
          currentWord: word,
          showWordPopup: true,
          isInVocabulary: true
        }, () => {
          console.log('弹窗状态已更新:', this.data.showWordPopup)
        })
      })
    } catch (e) {
      console.error('获取单词详情失败', e)
      wx.showToast({ title: '获取单词失败', icon: 'error' })
    }
  },

  closeWordPopup() {
    console.log('关闭弹窗')
    this.setData({ showWordPopup: false })
  },

  onWordAdded() {
    this.setData({ 
      showWordPopup: false,
      isInVocabulary: true 
    })
    this.loadStats()
  }
})
