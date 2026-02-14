import type { Book, User, Word } from '../../types'
import { bookApi } from '../../services/book'
import { wordApi } from '../../services/word'
import { cleanWord } from '../../utils/util'

interface IAppOption {
  globalData: {
    userInfo?: User
    token?: string
    userWords: Set<string>
  }
}

const app = getApp<IAppOption>()

interface ReadData {
  book: Book
  highlightWords: string[]
  showWordPopup: boolean
  currentWord: Word
  isInVocabulary: boolean
  showTranslatePopup: boolean
  currentSentence: string
}

Page<ReadData>({
  data: {
    book: {
      id: 0,
      user_id: 0,
      title: '',
      author: '',
      cover: '',
      content: '',
      progress: 0,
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
      this.loadBook(parseInt(options.id))
    }
    this.loadHighlightWords()
  },

  async loadBook(id: number) {
    try {
      const book = await bookApi.getDetail(id)
      wx.setNavigationBarTitle({ title: book.title.substring(0, 10) + '...' })
      this.setData({ book })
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
  }
})
