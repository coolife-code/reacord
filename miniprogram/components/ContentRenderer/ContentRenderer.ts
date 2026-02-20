import { cleanWord, getRandomColor } from '../../utils/util'
import { ColorConfig } from '../../utils/config'

interface Segment {
  id: string
  type: 'word' | 'punctuation' | 'whitespace'
  content: string
  isEnglish: boolean
  highlight?: boolean
  highlightColor?: string
}

interface Paragraph {
  id: number
  type: 'text' | 'dialogue' | 'quote' | 'empty'
  content: string
  segments: Segment[]
}

interface ContentRendererData {
  paragraphs: Paragraph[]
}

Component<ContentRendererData>({
  properties: {
    content: {
      type: Array,
      value: [],
      observer(newVal: any[]) {
        if (newVal && newVal.length > 0) {
          this.processContent(newVal)
        }
      },
    },
    highlightWords: {
      type: Array,
      value: [],
    },
    fontSize: {
      type: Number,
      value: 16,
    },
    lineHeight: {
      type: Number,
      value: 1.8,
    },
    theme: {
      type: String,
      value: 'light',
    },
  },

  data: {
    paragraphs: [],
  },

  methods: {
    processContent(content: any[]) {
      const highlightWords = this.data.highlightWords as string[]
      const wordColorMap = new Map<string, string>()
      const highlightSet = new Set(highlightWords.map(w => w.toLowerCase()))

      highlightWords.forEach(word => {
        const cleanW = word.toLowerCase()
        if (!wordColorMap.has(cleanW)) {
          wordColorMap.set(cleanW, getRandomColor(cleanW, ColorConfig.highlightColors))
        }
      })

      const paragraphs: Paragraph[] = content.map((para, index) => {
        const segments: Segment[] = []
        let segmentId = 0

        if (para.segments && Array.isArray(para.segments)) {
          para.segments.forEach((seg: any) => {
            if (seg.type === 'word') {
              const cleanW = cleanWord(seg.content)
              const isHighlight = cleanW && highlightSet.has(cleanW.toLowerCase())

              segments.push({
                id: `seg-${index}-${segmentId++}`,
                type: 'word',
                content: seg.content,
                isEnglish: seg.isEnglish,
                highlight: isHighlight,
                highlightColor: isHighlight ? wordColorMap.get(cleanW.toLowerCase()) : undefined,
              })
            } else if (seg.type === 'punctuation' || seg.type === 'whitespace') {
              segments.push({
                id: `seg-${index}-${segmentId++}`,
                type: seg.type,
                content: seg.content,
                isEnglish: seg.isEnglish,
              })
            }
          })
        } else {
          segments.push({
            id: `seg-${index}-${segmentId++}`,
            type: 'word',
            content: para.content || '',
            isEnglish: true,
          })
        }

        return {
          id: para.id || index,
          type: para.type || 'text',
          content: para.content || '',
          segments,
        }
      })

      this.setData({ paragraphs })
    },

    onSegmentTap(e: WechatMiniprogram.TouchEvent) {
      const { word, type } = e.currentTarget.dataset
      console.log('Segment tapped:', { word, type })
      // 只有点击单词类型时才触发 wordtap 事件
      if (type === 'word' && word) {
        console.log('Triggering wordtap event with word:', word)
        this.triggerEvent('wordtap', { word })
      }
    },

    onParagraphLongPress(e: WechatMiniprogram.TouchEvent) {
      const { index } = e.currentTarget.dataset
      const paragraph = this.data.paragraphs[index]
      if (paragraph && paragraph.segments) {
        const text = paragraph.segments.map(s => s.content).join('')
        this.triggerEvent('longpress', { text, paragraphId: paragraph.id })
      }
    },

    onParagraphTap(e: WechatMiniprogram.TouchEvent) {
      const { index } = e.currentTarget.dataset
      this.triggerEvent('paragraphtap', { index })
    },
  },
})
