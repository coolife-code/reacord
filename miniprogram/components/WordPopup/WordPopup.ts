import type { Word } from '../../types'
import { wordApi } from '../../services/word'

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

  methods: {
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
          // 静默失败，不显示错误提示
          innerAudioContext.destroy()
        })
        
        innerAudioContext.onEnded(() => {
          innerAudioContext.destroy()
        })
        
        innerAudioContext.play()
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
        // 添加成功后关闭弹窗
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
