import type { Book, User, Word } from '../../types'
import { ebookService, ContentParagraph, ReadingProgress } from '../../services/ebook'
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
  bookId: number
  book: Book
  chapters: Array<{ id: number; title: string; word_count: number }>
  currentChapter: number
  currentChunk: number
  nextChapterId?: number
  nextChunkId?: number
  content: ContentParagraph[]
  chapterTitle: string
  hasMore: boolean
  highlightWords: string[]
  showWordPopup: boolean
  currentWord: Word | null
  isInVocabulary: boolean
  showTranslatePopup: boolean
  currentSentence: string
  isLoading: boolean
  isLoadingMore: boolean
  readingProgress: number
  showChapterList: boolean
  showSettings: boolean
  fontSize: number
  lineHeight: number
  theme: 'light' | 'dark' | 'sepia'
  showControls: boolean
}

Page<ReadData>({
  data: {
    bookId: 0,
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
    chapters: [],
    currentChapter: 0,
    currentChunk: 0,
    content: [],
    chapterTitle: '',
    hasMore: true,
    highlightWords: [],
    showWordPopup: false,
    currentWord: null,
    isInVocabulary: false,
    showTranslatePopup: false,
    currentSentence: '',
    isLoading: true,
    isLoadingMore: false,
    readingProgress: 0,
    showChapterList: false,
    showSettings: false,
    fontSize: 16,
    lineHeight: 1.8,
    theme: 'light',
    showControls: true,
  },

  onLoad(options: { id?: string }) {
    if (options.id) {
      const bookId = parseInt(options.id)
      this.setData({ bookId })
      this.loadBook(bookId)
      this.loadHighlightWords()
      this.loadSettings()
    }
  },

  onUnload() {
    this.saveProgress()
  },

  onHide() {
    this.saveProgress()
  },

  async loadBook(bookId: number) {
    try {
      this.setData({ isLoading: true })

      const [book, chapters, progress] = await Promise.all([
        ebookService.getDetail(bookId),
        ebookService.getChapters(bookId),
        ebookService.getProgress(bookId),
      ])

      this.setData({
        book,
        chapters,
        readingProgress: progress.percentage,
      })

      wx.setNavigationBarTitle({ title: book.title.substring(0, 10) + '...' })

      // 如果 progress.chapter_id 为 0 或 undefined，都从第一章开始加载
      const startChapterId = progress.chapter_id > 0 ? progress.chapter_id : undefined
      await this.loadContent(startChapterId, 0)
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'error' })
    } finally {
      this.setData({ isLoading: false })
    }
  },

  async loadContent(chapterId?: number, chunkId?: number, append = false) {
    try {
      if (!append) {
        this.setData({ isLoading: true })
      } else {
        this.setData({ isLoadingMore: true })
      }

      console.log('Loading content:', { bookId: this.data.bookId, chapterId, chunkId })
      const response = await ebookService.getContent(this.data.bookId, chapterId, chunkId)
      console.log('Content response:', response)

      const newContent = append ? [...this.data.content, ...response.paragraphs] : response.paragraphs

      this.setData({
        content: newContent,
        chapterTitle: response.chapterTitle,
        currentChapter: response.chapterId,
        currentChunk: response.chunkId,
        hasMore: response.hasMore,
        nextChunkId: response.nextChunkId,
        nextChapterId: response.nextChapterId,
      })

      if (!append) {
        wx.pageScrollTo({ scrollTop: 0, duration: 0 })
      }
    } catch (e) {
      console.error('Load content error:', e)
      wx.showToast({ title: '加载内容失败', icon: 'error' })
    } finally {
      this.setData({
        isLoading: false,
        isLoadingMore: false,
      })
    }
  },

  async loadMoreContent() {
    if (this.data.isLoadingMore || !this.data.hasMore) return

    const nextChapterId = this.data.nextChapterId !== undefined ? this.data.nextChapterId : this.data.currentChapter
    const nextChunkId = this.data.nextChunkId !== undefined ? this.data.nextChunkId : this.data.currentChunk + 1

    await this.loadContent(nextChapterId, nextChunkId, true)
  },

  loadHighlightWords() {
    const userWords = app.globalData.userWords
    this.setData({ highlightWords: Array.from(userWords) })
  },

  loadSettings() {
    const settings = wx.getStorageSync('readerSettings')
    if (settings) {
      this.setData({
        fontSize: settings.fontSize || 16,
        lineHeight: settings.lineHeight || 1.8,
        theme: settings.theme || 'light',
      })
    }
  },

  saveSettings() {
    wx.setStorageSync('readerSettings', {
      fontSize: this.data.fontSize,
      lineHeight: this.data.lineHeight,
      theme: this.data.theme,
    })
  },

  async saveProgress() {
    if (!this.data.bookId) return

    try {
      const progress: ReadingProgress = {
        chapter_id: this.data.currentChapter,
        paragraph_id: (this.data.content[0] && this.data.content[0].id) || 0,
        char_offset: 0,
        percentage: this.calculateProgress(),
      }

      await ebookService.saveProgress(this.data.bookId, progress)
    } catch (e) {
      console.error('Save progress failed:', e)
    }
  },

  calculateProgress(): number {
    const currentChapterIndex = this.data.chapters.findIndex(c => c.id === this.data.currentChapter)
    if (currentChapterIndex < 0) return 0

    const totalChapters = this.data.chapters.length
    const baseProgress = (currentChapterIndex / totalChapters) * 100
    const chapterProgress = this.data.hasMore ? 0 : 100 / totalChapters

    return Math.round(baseProgress + chapterProgress)
  },

  async onWordTap(e: WechatMiniprogram.CustomEvent<{ word: string }>) {
    console.log('onWordTap called with:', e.detail)
    const word = cleanWord(e.detail.word)
    console.log('Cleaned word:', word)
    if (!word) return

    try {
      const wordData = await wordApi.getWord(word)
      console.log('Word data received:', wordData)
      const isInVocabulary = app.globalData.userWords.has(word.toLowerCase())
      this.setData({
        showWordPopup: true,
        currentWord: wordData,
        isInVocabulary,
      })
      console.log('Word popup should be shown, showWordPopup:', true)
    } catch (e) {
      console.error('Word query error:', e)
      wx.showToast({ title: '查询失败', icon: 'error' })
    }
  },

  closeWordPopup() {
    this.setData({ showWordPopup: false })
  },

  onWordAdded() {
    if (!this.data.currentWord) return

    const word = this.data.currentWord.word.toLowerCase()
    app.globalData.userWords.add(word)
    this.setData({
      isInVocabulary: true,
      highlightWords: [...this.data.highlightWords, word],
    })
  },

  onLongPress(e: WechatMiniprogram.CustomEvent<{ text: string; paragraphId: number }>) {
    const text = e.detail.text.trim()
    if (!text) return

    wx.showModal({
      title: '翻译句子',
      content: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
      confirmText: '翻译',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            showTranslatePopup: true,
            currentSentence: text,
          })
        }
      },
    })
  },

  closeTranslatePopup() {
    this.setData({ showTranslatePopup: false })
  },

  onScrollToLower() {
    this.loadMoreContent()
  },

  toggleChapterList() {
    this.setData({ showChapterList: !this.data.showChapterList })
  },

  async onChapterSelect(e: WechatMiniprogram.TouchEvent) {
    const chapterId = e.currentTarget.dataset.id
    await this.loadContent(chapterId, 0)
    this.setData({ showChapterList: false })
  },

  toggleSettings() {
    this.setData({ showSettings: !this.data.showSettings })
  },

  onFontSizeChange(e: WechatMiniprogram.TouchEvent) {
    const fontSize = e.detail.value
    this.setData({ fontSize })
    this.saveSettings()
  },

  onLineHeightChange(e: WechatMiniprogram.TouchEvent) {
    const lineHeight = e.detail.value
    this.setData({ lineHeight })
    this.saveSettings()
  },

  onThemeChange(e: WechatMiniprogram.TouchEvent) {
    const theme = e.currentTarget.dataset.theme
    this.setData({ theme })
    this.saveSettings()
  },

  toggleControls() {
    this.setData({ showControls: !this.data.showControls })
  },

  onPrevChapter() {
    const currentIndex = this.data.chapters.findIndex(c => c.id === this.data.currentChapter)
    if (currentIndex > 0) {
      const prevChapter = this.data.chapters[currentIndex - 1]
      this.loadContent(prevChapter.id, 0)
    }
  },

  onNextChapter() {
    const currentIndex = this.data.chapters.findIndex(c => c.id === this.data.currentChapter)
    if (currentIndex < this.data.chapters.length - 1) {
      const nextChapter = this.data.chapters[currentIndex + 1]
      this.loadContent(nextChapter.id, 0)
    }
  },
})
