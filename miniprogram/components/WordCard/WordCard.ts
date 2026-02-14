Component({
  properties: {
    word: {
      type: String,
      value: ''
    },
    phonetic: {
      type: String,
      value: ''
    },
    definition: {
      type: String,
      value: ''
    },
    status: {
      type: Number,
      value: undefined
    },
    recognizeCount: {
      type: Number,
      value: undefined
    }
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { word: this.properties.word })
    }
  }
})
