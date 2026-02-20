import { JSDOM } from 'jsdom'
import { ParsedParagraph, TextSegment } from './BookParser.js'

export class HtmlToTextConverter {
  convert(html: string): ParsedParagraph[] {
    console.log('HtmlToText converting, HTML length:', html.length)
    
    // 如果 HTML 为空或太短，直接返回
    if (!html || html.length < 10) {
      console.log('HTML too short, returning empty')
      return []
    }
    
    const dom = new JSDOM(html)
    const document = dom.window.document

    const paragraphs: ParsedParagraph[] = []
    let paragraphId = 0

    // 获取 body 或整个文档的内容
    const body = document.body || document
    
    console.log('Body found:', !!document.body)
    console.log('Body text content preview:', body.textContent?.substring(0, 200))

    // 遍历所有段落元素 - 扩大选择范围
    const elements = body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, div, li, section, article, span')
    
    console.log('Found elements count:', elements.length)

    for (const element of elements) {
      // 跳过脚本和样式标签
      if (element.tagName === 'SCRIPT' || element.tagName === 'STYLE') {
        continue
      }

      // 获取纯文本内容
      let text = this.extractTextContent(element)

      // 清理文本
      text = this.cleanText(text)

      if (!text || text.trim().length === 0) {
        continue
      }

      // 确定段落类型
      const type = this.detectParagraphType(element.tagName)

      // 分词
      const segments = this.segmentText(text)

      paragraphs.push({
        id: paragraphId++,
        type,
        content: text,
        segments,
      })
    }

    // 如果没有找到段落，尝试直接获取文本
    if (paragraphs.length === 0) {
      const text = this.cleanText(body.textContent || '')
      if (text) {
        paragraphs.push({
          id: 0,
          type: 'text',
          content: text,
          segments: this.segmentText(text),
        })
      }
    }

    return paragraphs
  }

  private extractTextContent(element: Element): string {
    // 克隆元素以避免修改原始 DOM
    const clone = element.cloneNode(true) as Element

    // 移除脚本和样式标签
    const scripts = clone.querySelectorAll('script, style')
    scripts.forEach((script) => script.remove())

    // 获取文本内容
    return clone.textContent || ''
  }

  private cleanText(text: string): string {
    return (
      text
        // 解码 HTML 实体
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        // 合并多个空白字符
        .replace(/\s+/g, ' ')
        // 去除首尾空白
        .trim()
    )
  }

  private detectParagraphType(tagName: string): 'text' | 'dialogue' | 'quote' | 'empty' {
    const tag = tagName.toLowerCase()

    if (tag === 'li') {
      return 'text'
    }

    if (tag.match(/^h[1-6]$/)) {
      return 'text'
    }

    return 'text'
  }

  private segmentText(text: string): TextSegment[] {
    const segments: TextSegment[] = []
    const regex =
      /([a-zA-Z]+(?:[-'][a-zA-Z]+)*)|([\u4e00-\u9fa5]+)|(\s+)|([.,!?;:"'""''()\[\]{}«»「」『』—–…]+)|([^\s\w\u4e00-\u9fa5]+)/g

    let match
    while ((match = regex.exec(text)) !== null) {
      const [fullMatch, englishWord, chineseChars, whitespace, punctuation, other] = match

      if (englishWord) {
        segments.push({
          type: 'word',
          content: englishWord,
          isEnglish: true,
        })
      } else if (chineseChars) {
        segments.push({
          type: 'word',
          content: chineseChars,
          isEnglish: false,
        })
      } else if (whitespace) {
        segments.push({
          type: 'whitespace',
          content: whitespace,
          isEnglish: true,
        })
      } else if (punctuation) {
        segments.push({
          type: 'punctuation',
          content: punctuation,
          isEnglish: /^[.,!?;:"'""''()\[\]{}«»]+$/.test(punctuation),
        })
      } else if (other) {
        segments.push({
          type: 'punctuation',
          content: other,
          isEnglish: false,
        })
      }
    }

    return segments
  }
}
