import type { User, Word } from '../../types'
import { articleApi } from '../../services/article'
import { wordApi } from '../../services/word'
import { cleanWord } from '../../utils/util'

interface IAppOption {
  globalData: {
    userInfo?: User
    token?: string
    userWords: Set<string>
  }
  checkLogin(): Promise<boolean>
  getUserWords(): Promise<void>
}

const app = getApp<IAppOption>()

interface ArticleData {
  article: {
    id: number
    user_id: number
    title: string
    source: string
    content: string
    url: string
    cover_image?: string
    created_at: string
    in_library?: boolean
  }
  highlightWords: string[]
  showWordPopup: boolean
  currentWord: Word
  isInVocabulary: boolean
  showTranslatePopup: boolean
  currentSentence: string
}

Page<ArticleData>({
  data: {
    article: {
      id: 0,
      user_id: 0,
      title: '',
      source: '',
      content: '',
      url: '',
      created_at: ''
    },
    highlightWords: [],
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
    isInVocabulary: false,
    showTranslatePopup: false,
    currentSentence: ''
  },

  onLoad(options: { id?: string }) {
    if (options.id) {
      this.loadArticle(parseInt(options.id))
    }
    this.loadHighlightWords()
  },

  async loadArticle(id: number) {
    try {
      const article = await articleApi.getDetail(id)
      wx.setNavigationBarTitle({ title: article.title.substring(0, 10) + '...' })
      this.setData({ article })
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'error' })
    }
  },

  loadHighlightWords() {
    const userWords = app.globalData.userWords
    this.setData({ highlightWords: Array.from(userWords) })
  },

  async onWordTap(e: WechatMiniprogram.CustomEvent<{ word: string }>) {
    const word = cleanWord(e.detail.word)
    if (!word) return

    try {
      const wordData = await wordApi.getWord(word)
      const isInVocabulary = app.globalData.userWords.has(word.toLowerCase())
      this.setData({
        showWordPopup: true,
        currentWord: wordData,
        isInVocabulary
      })
    } catch (e) {
      wx.showToast({ title: '查询失败', icon: 'error' })
    }
  },

  closeWordPopup() {
    this.setData({ showWordPopup: false })
  },

  onWordAdded() {
    const word = this.data.currentWord.word.toLowerCase()
    app.globalData.userWords.add(word)
    this.setData({
      isInVocabulary: true,
      highlightWords: [...this.data.highlightWords, word]
    })
  },

  onLongPress(e: WechatMiniprogram.CustomEvent<{ text: string }>) {
    const text = e.detail.text.trim()
    if (!text) return

    wx.showModal({
      title: '翻译句子',
      content: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
      success: (res) => {
        if (res.confirm) {
          this.setData({
            showTranslatePopup: true,
            currentSentence: text
          })
        }
      }
    })
  },

  closeTranslatePopup() {
    this.setData({ showTranslatePopup: false })
  },

  async addToLibrary() {
    try {
      await articleApi.addToLibrary(this.data.article.id)
      this.setData({ 'article.in_library': true })
      wx.showToast({ title: '已加入文库', icon: 'success' })
    } catch (e) {
      console.error('Add to library error:', e)
      wx.showToast({ title: '添加失败', icon: 'error' })
    }
  },

  openOriginalUrl() {
    const url = this.data.article.url
    if (url) {
      wx.setClipboardData({
        data: url,
        success: () => {
          wx.showToast({
            title: '链接已复制',
            icon: 'success'
          })
        }
      })
    }
  }
})
