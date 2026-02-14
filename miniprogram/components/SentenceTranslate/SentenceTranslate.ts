import { translateApi } from '../../services/translate'

Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    originalText: {
      type: String,
      value: ''
    }
  },

  data: {
    translatedText: '',
    loading: false
  },

  observers: {
    'visible, originalText': function(visible: boolean, originalText: string) {
      if (visible && originalText) {
        this.translateText(originalText)
      }
    }
  },

  methods: {
    onClose() {
      this.setData({ translatedText: '', loading: false })
      this.triggerEvent('close')
    },

    stopPropagation() {},

    async translateText(text: string) {
      this.setData({ loading: true, translatedText: '' })
      try {
        const res = await translateApi.translateSentence(text)
        this.setData({ translatedText: res.translation || '翻译失败' })
      } catch (e) {
        this.setData({ translatedText: '翻译失败，请稍后重试' })
      } finally {
        this.setData({ loading: false })
      }
    }
  }
})
