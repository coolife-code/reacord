import type { User, Word, WordMemoryCard } from '../../types'
import { wordApi } from '../../services/word'
import { aiMemoryApi } from '../../services/ai-memory'

interface IAppOption {
  globalData: {
    userInfo?: User
  }
}

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    word: {
      type: Object as () => Word,
      value: {
        id: 0,
        word: '',
        phonetic: '',
        audio_url: '',
        definition: [],
        examples: [],
        translation: []
      }
    },
    isInVocabulary: {
      type: Boolean,
      value: false
    }
  },

  data: {
    isTutor: false,
    tutorExpired: false,
    memoryLoading: false,
    memoryVisible: false,
    memoryError: '',
    memoryCard: null as WordMemoryCard | null
  },

  observers: {
    visible(visible: boolean) {
      if (visible) {
        this.refreshTutorStatus()
        this.resetMemoryState()
      }
    },
    'word.word'() {
      this.resetMemoryState()
    }
  },

  methods: {
    refreshTutorStatus() {
      const app = getApp<IAppOption>()
      const userInfo = app.globalData.userInfo
      const isTutor = userInfo?.role === 'tutor'
      const tutorExpired = Boolean(
        userInfo?.tutor_expired_at &&
        new Date(userInfo.tutor_expired_at).getTime() < Date.now()
      )
      this.setData({ isTutor, tutorExpired })
    },

    resetMemoryState() {
      this.setData({
        memoryLoading: false,
        memoryVisible: false,
        memoryError: '',
        memoryCard: null
      })
    },

    onClose() {
      this.triggerEvent('close')
    },

    stopPropagation() {},

    playAudio() {
      if (this.properties.word.audio_url) {
        const innerAudioContext = wx.createInnerAudioContext()
        innerAudioContext.src = this.properties.word.audio_url

        innerAudioContext.onError((err) => {
          console.error('Audio play error:', err)
          innerAudioContext.destroy()
        })

        innerAudioContext.onEnded(() => {
          innerAudioContext.destroy()
        })

        innerAudioContext.play()
      }
    },

    async openMemoryCard() {
      if (!this.data.isTutor) {
        wx.showModal({
          title: '阅读导师专享',
          content: '开通阅读导师后可使用助记卡功能',
          showCancel: false
        })
        return
      }

      if (this.data.tutorExpired) {
        wx.showToast({
          title: '导师权益已过期',
          icon: 'none'
        })
        return
      }

      const word = this.properties.word.word
      if (!word) {
        return
      }

      this.setData({
        memoryVisible: true,
        memoryLoading: true,
        memoryError: ''
      })

      try {
        const card = await aiMemoryApi.getWordMemory(word)
        this.setData({
          memoryCard: card,
          memoryLoading: false
        })
      } catch (_error) {
        try {
          const card = await aiMemoryApi.createWordMemory(word)
          this.setData({
            memoryCard: card,
            memoryLoading: false
          })
        } catch (createError) {
          const message = createError instanceof Error ? createError.message : '生成失败'
          this.setData({
            memoryError: message,
            memoryLoading: false
          })
        }
      }
    },

    closeMemoryCard() {
      this.setData({ memoryVisible: false })
    },

    async regenerateMemoryCard() {
      const word = this.properties.word.word
      if (!word) {
        return
      }

      this.setData({
        memoryLoading: true,
        memoryError: ''
      })

      try {
        const card = await aiMemoryApi.createWordMemory(word, true)
        this.setData({
          memoryCard: card,
          memoryLoading: false
        })
      } catch (error) {
        const message = error instanceof Error ? error.message : '重试失败'
        this.setData({
          memoryError: message,
          memoryLoading: false
        })
      }
    },

    async addToVocabulary() {
      try {
        await wordApi.addToVocabulary(this.properties.word.id)
        wx.showToast({
          title: '已加入单词本',
          icon: 'success'
        })
        this.triggerEvent('added')
        this.triggerEvent('close')
      } catch (e) {
        wx.showToast({
          title: '添加失败',
          icon: 'error'
        })
      }
    }
  }
})
