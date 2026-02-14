import type { Word, GameCard } from '../../types'
import { gameApi } from '../../services/game'

interface GameData {
  gameType: 'vocabulary' | 'cet4' | 'cet6'
  cards: GameCard[]
  score: number
  matchedPairs: number
  totalPairs: number
  flippedCards: number[]
  gameStarted: boolean
  gameOver: boolean
  canFlip: boolean
}

Page<GameData>({
  data: {
    gameType: 'vocabulary',
    cards: [],
    score: 0,
    matchedPairs: 0,
    totalPairs: 8,
    flippedCards: [],
    gameStarted: false,
    gameOver: false,
    canFlip: true
  },

  selectType(e: WechatMiniprogram.TouchEvent) {
    const type = e.currentTarget.dataset.type
    this.setData({ gameType: type })
  },

  async startGame() {
    this.setData({
      gameStarted: true,
      gameOver: false,
      score: 0,
      matchedPairs: 0,
      flippedCards: [],
      canFlip: true
    })

    try {
      const words = await gameApi.getGameWords(this.data.gameType, 8)
      this.initCards(words)
    } catch (e) {
      console.error('获取游戏单词失败', e)
      this.initMockCards()
    }
  },

  initCards(words: Word[]) {
    const cards: GameCard[] = []
    let id = 0

    words.forEach((word, index) => {
      cards.push({
        id: id++,
        type: 'word',
        content: word.word,
        wordId: index,
        matched: false,
        flipped: false
      })
      
      const definition = word.definition && word.definition[0] 
        ? word.definition[0].definitions?.[0] || word.translation?.[0] || '释义'
        : word.translation?.[0] || '释义'
      
      cards.push({
        id: id++,
        type: 'meaning',
        content: definition,
        wordId: index,
        matched: false,
        flipped: false
      })
    })

    this.shuffleCards(cards)
    this.setData({ cards, totalPairs: words.length })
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

    const cards: GameCard[] = []
    let id = 0

    mockWords.forEach((word, index) => {
      cards.push({
        id: id++,
        type: 'word',
        content: word.word,
        wordId: index,
        matched: false,
        flipped: false
      })
      cards.push({
        id: id++,
        type: 'meaning',
        content: word.meaning,
        wordId: index,
        matched: false,
        flipped: false
      })
    })

    this.shuffleCards(cards)
    this.setData({ cards, totalPairs: 8 })
  },

  shuffleCards(cards: GameCard[]) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]]
    }
  },

  flipCard(e: WechatMiniprogram.TouchEvent) {
    if (!this.data.canFlip) return

    const index = e.currentTarget.dataset.index
    const card = this.data.cards[index]

    if (card.matched || card.flipped) return
    if (this.data.flippedCards.length >= 2) return

    const cards = [...this.data.cards]
    cards[index].flipped = true
    const flippedCards = [...this.data.flippedCards, index]

    this.setData({ cards, flippedCards })

    if (flippedCards.length === 2) {
      this.checkMatch(flippedCards)
    }
  },

  checkMatch(flippedCards: number[]) {
    this.setData({ canFlip: false })

    const [first, second] = flippedCards
    const card1 = this.data.cards[first]
    const card2 = this.data.cards[second]

    if (card1.wordId === card2.wordId && card1.type !== card2.type) {
      const cards = [...this.data.cards]
      cards[first].matched = true
      cards[second].matched = true
      
      this.setData({
        cards,
        score: this.data.score + 10,
        matchedPairs: this.data.matchedPairs + 1,
        flippedCards: [],
        canFlip: true
      })

      if (this.data.matchedPairs === this.data.totalPairs) {
        this.setData({ gameOver: true })
      }
    } else {
      setTimeout(() => {
        const cards = [...this.data.cards]
        cards[first].flipped = false
        cards[second].flipped = false
        this.setData({
          cards,
          flippedCards: [],
          canFlip: true
        })
      }, 1000)
    }
  },

  restartGame() {
    this.startGame()
  }
})
