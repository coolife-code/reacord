import { cleanWord, getRandomColor } from '../../utils/util'
import { ColorConfig, AppConfig } from '../../utils/config'

interface Segment {
  id: string
  type: 'text' | 'word'
  content: string
  highlight: boolean
  color: string
}

interface Paragraph {
  type: 'text' | 'image'
  segments?: Segment[]
  imageSrc?: string
  imageLocal?: string
}

interface ArticleContentData {
  paragraphs: Paragraph[]
}

Component<ArticleContentData>({
  properties: {
    content: {
      type: String,
      value: ''
    },
    highlightWords: {
      type: Array as () => string[],
      value: []
    },
    coverImage: {
      type: String,
      value: ''
    }
  },

  data: {
    paragraphs: []
  },

  observers: {
    'content, highlightWords, coverImage': function(content: string, highlightWords: string[], coverImage: string) {
      this.parseContent(content, highlightWords, coverImage)
    }
  },

  methods: {
    parseContent(content: string, highlightWords: string[], coverImage: string = '') {
      const wordColorMap = new Map<string, string>()
      const highlightSet = new Set(highlightWords.map(w => w.toLowerCase()))
      
      highlightWords.forEach(word => {
        const cleanW = word.toLowerCase()
        if (!wordColorMap.has(cleanW)) {
          wordColorMap.set(cleanW, getRandomColor(cleanW, ColorConfig.highlightColors))
        }
      })

      const paragraphs: Paragraph[] = []
      
      const imgRegex = /<img[^>]*src=["']([^"']+)["'][^>]*>/gi
      let lastIndex = 0
      let match
      let idCounter = 0
      let isFirstImage = true
      
      while ((match = imgRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
          const textBefore = content.substring(lastIndex, match.index)
          const textParagraphs = this.parseTextContent(textBefore, highlightSet, wordColorMap, idCounter)
          paragraphs.push(...textParagraphs.paragraphs)
          idCounter = textParagraphs.idCounter
        }
        
        const imageSrc = match[1]
        
        // 如果是第一张图片且与封面图片相同，则跳过
        if (isFirstImage && coverImage && this.isSameImage(imageSrc, coverImage)) {
          isFirstImage = false
          lastIndex = match.index + match[0].length
          continue
        }
        isFirstImage = false
        
        const imagePara: Paragraph = {
          type: 'image',
          imageSrc: imageSrc,
          imageLocal: ''
        }
        paragraphs.push(imagePara)
        this.downloadImage(imageSrc, paragraphs.length - 1)
        
        lastIndex = match.index + match[0].length
      }
      
      if (lastIndex < content.length) {
        const remainingText = content.substring(lastIndex)
        const textParagraphs = this.parseTextContent(remainingText, highlightSet, wordColorMap, idCounter)
        paragraphs.push(...textParagraphs.paragraphs)
      }

      this.setData({ paragraphs })
    },

    downloadImage(url: string, index: number) {
      const proxyUrl = `${AppConfig.baseUrl}/image-proxy?url=${encodeURIComponent(url)}`
      
      wx.downloadFile({
        url: proxyUrl,
        success: (res) => {
          if (res.statusCode === 200) {
            const paragraphs = this.data.paragraphs
            if (paragraphs[index] && paragraphs[index].type === 'image') {
              paragraphs[index].imageLocal = res.tempFilePath
              this.setData({ paragraphs })
            }
          }
        }
      })
    },

    parseTextContent(text: string, highlightSet: Set<string>, wordColorMap: Map<string, string>, startId: number): { paragraphs: Paragraph[]; idCounter: number } {
      const paragraphs: Paragraph[] = []
      let idCounter = startId
      
      const cleanText = text
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<\/h[1-6]>/gi, '\n\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/[^\S\n]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
      
      if (!cleanText) return { paragraphs, idCounter }

      const textParagraphs = cleanText.split(/\n\n+/).map(para => {
        const segments: Segment[] = []
        let currentText = ''
        
        const words = para.match(/[a-zA-Z]+|[^a-zA-Z]+/g) || []
        
        words.forEach(part => {
          if (/^[a-zA-Z]+$/.test(part)) {
            if (currentText) {
              segments.push({
                id: `text-${idCounter++}`,
                type: 'text',
                content: currentText,
                highlight: false,
                color: ''
              })
              currentText = ''
            }
            
            const cleanW = cleanWord(part)
            const isHighlight = highlightSet.has(cleanW)
            
            segments.push({
              id: `word-${idCounter++}`,
              type: 'word',
              content: part,
              highlight: isHighlight,
              color: isHighlight ? (wordColorMap.get(cleanW) || '') : ''
            })
          } else {
            currentText += part
          }
        })
        
        if (currentText) {
          segments.push({
            id: `text-${idCounter++}`,
            type: 'text',
            content: currentText,
            highlight: false,
            color: ''
          })
        }
        
        return { type: 'text' as const, segments }
      })

      return { paragraphs: textParagraphs, idCounter }
    },

    onWordTap(e: WechatMiniprogram.TouchEvent) {
      const word = e.currentTarget.dataset.word
      this.triggerEvent('wordtap', { word })
    },

    onParagraphLongPress(e: WechatMiniprogram.TouchEvent) {
      const index = e.currentTarget.dataset.index
      const paragraph = this.data.paragraphs[index]
      if (paragraph.type === 'text' && paragraph.segments) {
        const text = paragraph.segments.map(s => s.content).join('')
        this.triggerEvent('longpress', { text })
      }
    },

    onImageTap(e: WechatMiniprogram.TouchEvent) {
      const src = e.currentTarget.dataset.local || e.currentTarget.dataset.src
      wx.previewImage({
        current: src,
        urls: [src]
      })
    },

    /**
     * 比较两个图片URL是否相同
     * 处理可能的URL编码差异和协议差异
     */
    isSameImage(src1: string, src2: string): boolean {
      if (!src1 || !src2) return false
      
      // 解码URL
      const decode = (url: string) => {
        try {
          return decodeURIComponent(url)
        } catch {
          return url
        }
      }
      
      const url1 = decode(src1).trim()
      const url2 = decode(src2).trim()
      
      // 直接比较
      if (url1 === url2) return true
      
      // 去除协议头后比较
      const normalize = (url: string) => {
        return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
      }
      
      return normalize(url1) === normalize(url2)
    }
  }
})
