import type { Word, GameCard } from '../../types'
import { gameApi } from '../../services/game'

interface GameData {
  gameType: 'vocabulary' | 'cet4' | 'cet6'
  cards: GameCard[]
  score: number
  matchedPairs: number
  totalPairs: number
  selectedCards: number[]
  gameStarted: boolean
  gameOver: boolean
  canSelect: boolean
  timeLeft: number
  timer: number | null
}

const GAME_DURATION = 120

Page<GameData>({
  data: {
    gameType: 'vocabulary',
    cards: [],
    score: 0,
    matchedPairs: 0,
    totalPairs: 8,
    selectedCards: [],
    gameStarted: false,
    gameOver: false,
    canSelect: true,
    timeLeft: GAME_DURATION,
    timer: null
  },

  onUnload() {
    this.clearTimer()
  },

  onHide() {
    this.clearTimer()
  },

  clearTimer() {
    if (this.data.timer) {
      clearInterval(this.data.timer)
      this.setData({ timer: null })
    }
  },

  startTimer() {
    this.clearTimer()
    this.setData({ timeLeft: GAME_DURATION })
    
    const timer = setInterval(() => {
      const timeLeft = this.data.timeLeft - 1
      this.setData({ timeLeft })
      
      if (timeLeft <= 0) {
        this.clearTimer()
        this.setData({ gameOver: true })
      }
    }, 1000) as unknown as number
    
    this.setData({ timer })
  },

  selectType(e: WechatMiniprogram.TouchEvent) {
    const type = e.currentTarget.dataset.type
    this.setData({ gameType: type })
  },

  async startGame() {
    this.clearTimer()
    
    this.setData({
      gameStarted: true,
      gameOver: false,
      score: 0,
      matchedPairs: 0,
      selectedCards: [],
      canSelect: true,
      timeLeft: GAME_DURATION
    })

    try {
      const words = await gameApi.getGameWords(this.data.gameType, 8)
      const randomWords = this.shuffleArray([...words]).slice(0, 8)
      this.initCards(randomWords)
      this.startTimer()
    } catch (e) {
      console.error('获取游戏单词失败', e)
      this.initMockCards()
      this.startTimer()
    }
  },

  shuffleArray<T>(array: T[]): T[] {
    const result = [...array]
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]]
    }
    return result
  },

  initCards(words: Word[]) {
    const cards: GameCard[] = []
    let id = 0

    const shuffledWords = this.shuffleArray([...words])

    shuffledWords.forEach((word, index) => {
      cards.push({
        id: id++,
        type: 'word',
        content: word.word,
        wordId: index,
        matched: false,
        flipped: true
      })
      
      let definition = '释义'
      if (word.definition && word.definition.length > 0) {
        const def = word.definition[0]
        if (typeof def === 'string') {
          definition = def
        } else if (def.definitions) {
          definition = def.definitions[0]
        }
      } else if (word.translation && word.translation.length > 0) {
        definition = word.translation[0]
      }
      
      cards.push({
        id: id++,
        type: 'meaning',
        content: definition,
        wordId: index,
        matched: false,
        flipped: true
      })
    })

    this.shuffleCards(cards)
    this.setData({ cards, totalPairs: shuffledWords.length })
  },

  initMockCards() {
    const mockWords = [
      { word: 'apple', meaning: '苹果' },
      { word: 'book', meaning: '书' },
      { word: 'cat', meaning: '猫' },
      { word: 'dog', meaning: '狗' },
      { word: 'elephant', meaning: '大象' },
      { word: 'fish', meaning: '鱼' },
      { word: 'girl', meaning: '女孩' },
      { word: 'house', meaning: '房子' }
    ]

    const shuffledMockWords = this.shuffleArray([...mockWords]).slice(0, 8)
    const cards: GameCard[] = []
    let id = 0

    shuffledMockWords.forEach((word, index) => {
      cards.push({
        id: id++,
        type: 'word',
        content: word.word,
        wordId: index,
        matched: false,
        flipped: true
      })
      cards.push({
        id: id++,
        type: 'meaning',
        content: word.meaning,
        wordId: index,
        matched: false,
        flipped: true
      })
    })

    this.shuffleCards(cards)
    this.setData({ cards, totalPairs: shuffledMockWords.length })
  },

  shuffleCards(cards: GameCard[]) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]]
    }
  },

  playMatchSound() {
    const innerAudioContext = wx.createInnerAudioContext()
    innerAudioContext.src = '/assets/sounds/correct.mp3'
    innerAudioContext.play()
    innerAudioContext.onEnded(() => {
      innerAudioContext.destroy()
    })
    innerAudioContext.onError(() => {
      innerAudioContext.destroy()
    })
  },

  playErrorSound() {
    const innerAudioContext = wx.createInnerAudioContext()
    innerAudioContext.src = '/assets/sounds/error.mp3'
    innerAudioContext.play()
    innerAudioContext.onEnded(() => {
      innerAudioContext.destroy()
    })
    innerAudioContext.onError(() => {
      innerAudioContext.destroy()
    })
  },

  selectCard(e: WechatMiniprogram.TouchEvent) {
    if (!this.data.canSelect) return

    const index = e.currentTarget.dataset.index
    const card = this.data.cards[index]

    if (card.matched || card.selected) return
    if (this.data.selectedCards.length >= 2) return

    const cards = [...this.data.cards]
    cards[index].selected = true
    const selectedCards = [...this.data.selectedCards, index]

    this.setData({ cards, selectedCards })

    if (selectedCards.length === 2) {
      this.checkMatch(selectedCards)
    }
  },

  checkMatch(selectedCards: number[]) {
    this.setData({ canSelect: false })

    const [first, second] = selectedCards
    const card1 = this.data.cards[first]
    const card2 = this.data.cards[second]

    if (card1.wordId === card2.wordId && card1.type !== card2.type) {
      this.playMatchSound()
      
      const cards = [...this.data.cards]
      cards[first].matched = true
      cards[second].matched = true
      cards[first].selected = false
      cards[second].selected = false
      
      const newMatchedPairs = this.data.matchedPairs + 1
      
      this.setData({
        cards,
        score: this.data.score + 10,
        matchedPairs: newMatchedPairs,
        selectedCards: [],
        canSelect: true
      })

      if (newMatchedPairs >= this.data.totalPairs) {
        this.clearTimer()
        this.setData({ gameOver: true })
      }
    } else {
      this.playErrorSound()
      setTimeout(() => {
        const cards = [...this.data.cards]
        cards[first].selected = false
        cards[second].selected = false
        this.setData({
          cards,
          selectedCards: [],
          canSelect: true
        })
      }, 800)
    }
  },

  restartGame() {
    this.startGame()
  }
})
