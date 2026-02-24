import type { UserWord, Word } from '../../types'
import { wordApi } from '../../services/word'

interface GroupedWords {
  alpha: string
  words: UserWord[]
}

interface ListData {
  keyword: string
  currentAlpha: string
  alphaList: string[]
  allWords: UserWord[]
  groupedWords: GroupedWords[]
  scrollTo: string
  showWordPopup: boolean
  currentWord: Word
  isInVocabulary: boolean
}

Page<ListData>({
  data: {
    keyword: '',
    currentAlpha: '',
    alphaList: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split(''),
    allWords: [],
    groupedWords: [],
    scrollTo: '',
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

  onLoad(options: { word?: string }) {
    this.loadWords()
    if (options.word) {
      this.setData({ keyword: options.word })
    }
  },

  async loadWords() {
    try {
      const res = await wordApi.getVocabularyList({ page: 1, size: 1000 })
      const allWords = res.list || []
      this.setData({ allWords })
      this.groupWords(allWords)
    } catch (e) {
      console.error('加载单词列表失败', e)
    }
  },

  groupWords(words: UserWord[]) {
    const groups: Map<string, UserWord[]> = new Map()
    
    words.forEach(word => {
      const firstChar = word.word.charAt(0).toUpperCase()
      const alpha = /[A-Z]/.test(firstChar) ? firstChar : '#'
      
      if (!groups.has(alpha)) {
        groups.set(alpha, [])
      }
      groups.get(alpha)!.push(word)
    })

    const groupedWords = Array.from(groups.entries())
      .sort((a, b) => {
        if (a[0] === '#') return 1
        if (b[0] === '#') return -1
        return a[0].localeCompare(b[0])
      })
      .map(([alpha, words]) => ({ alpha, words }))

    this.setData({ groupedWords })
  },

  onSearch(e: WechatMiniprogram.Input) {
    const keyword = e.detail.value.toLowerCase()
    this.setData({ keyword })
    
    const filtered = this.data.allWords.filter(w => 
      w.word.toLowerCase().includes(keyword)
    )
    this.groupWords(filtered)
  },

  selectAlpha(e: WechatMiniprogram.TouchEvent) {
    const alpha = e.currentTarget.dataset.alpha
    this.setData({
      currentAlpha: alpha,
      scrollTo: `alpha-${alpha}`
    })
  },

  async onWordTap(e: WechatMiniprogram.CustomEvent<{ word: string }>) {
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
    this.loadWords()
  }
})
