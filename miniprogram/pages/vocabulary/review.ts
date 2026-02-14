import type { ReviewWord } from '../../types'
import { wordApi } from '../../services/word'

interface ReviewData {
  words: ReviewWord[]
  currentIndex: number
  currentWord: ReviewWord | null
  showDetail: boolean
  progress: number
  total: number
  finished: boolean
}

Page<ReviewData>({
  data: {
    words: [],
    currentIndex: 0,
    currentWord: null,
    showDetail: false,
    progress: 0,
    total: 0,
    finished: false
  },

  onLoad() {
    this.loadReviewWords()
  },

  async loadReviewWords() {
    try {
      const words = await wordApi.getReviewWords()
      this.setData({
        words,
        total: words.length,
        currentWord: words[0] || null,
        currentIndex: 0,
        progress: 0,
        finished: words.length === 0
      })
    } catch (e) {
      console.error('加载复习单词失败', e)
      this.setData({ finished: true })
    }
  },

  onKnow() {
    this.processReview(true)
  },

  onDontKnow() {
    this.processReview(false)
  },

  async processReview(known: boolean) {
    const word = this.data.currentWord
    if (!word) return

    this.setData({ showDetail: true })

    if (known) {
      try {
        const newCount = (word as any).recognize_count + 1
        await wordApi.updateRecognizeCount((word as any).id, newCount)
      } catch (e) {
        console.error('更新复习状态失败', e)
      }
    }
  },

  nextWord() {
    const nextIndex = this.data.currentIndex + 1
    const progress = ((nextIndex) / this.data.total) * 100

    if (nextIndex >= this.data.words.length) {
      this.setData({
        finished: true,
        progress: 100
      })
      return
    }

    this.setData({
      currentIndex: nextIndex,
      currentWord: this.data.words[nextIndex],
      showDetail: false,
      progress
    })
  },

  goBack() {
    wx.navigateBack()
  }
})
