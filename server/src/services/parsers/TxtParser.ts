import {
  BookParser,
  BookMetadata,
  ParsedBook,
  ParsedChapter,
  ParsedParagraph,
  TextSegment,
  ParseOptions,
} from './BookParser.js'

const CHAPTER_PATTERNS = [
  { pattern: /^第[一二三四五六七八九十百千零]+章\s*.+$/m, name: 'chinese_numbered' },
  { pattern: /^第\d+章\s*.+$/m, name: 'numbered_chapter' },
  { pattern: /^Chapter\s+\d+[\s:.-]*.+$/im, name: 'english_chapter' },
  { pattern: /^CHAPTER\s+\d+[\s:.-]*.+$/m, name: 'uppercase_chapter' },
  { pattern: /^\d+[.．]\s*.+$/m, name: 'numbered_section' },
  { pattern: /^[\*#]+\s*.+$/m, name: 'markdown_header' },
  { pattern: /^(序章|序言|前言|引言|后记|尾声|附录)\s*$/m, name: 'special_chapter' },
  { pattern: /^Volume\s+\d+\s*$/im, name: 'volume' },
  { pattern: /^Part\s+\d+\s*$/im, name: 'part' },
  { pattern: /^Section\s+\d+\s*$/im, name: 'section' },
]

const METADATA_PATTERNS = {
  title: [
    /^书名[：:]\s*(.+)$/m,
    /^Title[：:]\s*(.+)$/im,
    /^《(.+)》$/m,
  ],
  author: [
    /^作者[：:]\s*(.+)$/m,
    /^Author[：:]\s*(.+)$/im,
    /^by\s+(.+)$/im,
    /^(.+)\s+著$/m,
  ],
  description: [/^简介[：:]\s*(.+)$/m, /^Description[：:]\s*(.+)$/im, /^简介\s*\n(.+)$/m],
}

export class TxtParser extends BookParser {
  readonly format = 'txt'
  readonly supportedExtensions = ['txt', 'text']

  detectFormat(fileBuffer: Buffer): boolean {
    // 首先检查是否是 ZIP 文件（EPUB），如果是则返回 false
    const zipSignature = Buffer.from([0x50, 0x4b, 0x03, 0x04])
    if (fileBuffer.length >= 4 && fileBuffer.slice(0, 4).equals(zipSignature)) {
      return false
    }

    const sample = fileBuffer.slice(0, 1024)

    const nullBytes = sample.filter(b => b === 0).length
    if (nullBytes > sample.length * 0.1) {
      return false
    }

    const textChars = sample.filter(b => (b >= 32 && b <= 126) || b === 9 || b === 10 || b === 13 || b >= 128).length

    return textChars / sample.length > 0.8
  }

  async parse(fileBuffer: Buffer, options: ParseOptions = {}): Promise<ParsedBook> {
    const encoding = options.encoding || (options.detectEncoding !== false ? this.detectEncoding(fileBuffer) : 'utf-8')

    const content = this.decodeBuffer(fileBuffer, encoding)
    const metadata = await this.extractMetadata(fileBuffer, encoding)

    const chapters = this.splitIntoChapters(content, metadata.title)

    let totalWords = 0
    let totalChars = 0

    for (const chapter of chapters) {
      totalWords += chapter.wordCount
      totalChars += chapter.charCount
    }

    return {
      title: metadata.title || 'Untitled',
      author: metadata.author,
      description: metadata.description,
      cover: metadata.cover,
      language: metadata.language || this.detectLanguage(content),
      format: 'txt',
      chapters,
      totalWords,
      totalChars,
      metadata,
    }
  }

  async extractMetadata(fileBuffer: Buffer, encoding?: string): Promise<BookMetadata> {
    const enc = encoding || this.detectEncoding(fileBuffer)
    const content = this.decodeBuffer(fileBuffer, enc)
    const lines = content.split('\n').slice(0, 100)

    let title: string | undefined
    let author: string | undefined
    let description: string | undefined

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue

      for (const pattern of METADATA_PATTERNS.title) {
        const match = trimmed.match(pattern)
        if (match && !title) {
          title = match[1].trim()
          break
        }
      }

      for (const pattern of METADATA_PATTERNS.author) {
        const match = trimmed.match(pattern)
        if (match && !author) {
          author = match[1].trim()
          break
        }
      }

      for (const pattern of METADATA_PATTERNS.description) {
        const match = trimmed.match(pattern)
        if (match && !description) {
          description = match[1].trim()
          break
        }
      }
    }

    if (!title) {
      const firstNonEmptyLine = lines.find(line => line.trim() && !line.trim().match(/^第[一二三四五六七八九十百千零]+章|^第\d+章|^Chapter\s+\d+/i))
      if (firstNonEmptyLine) {
        title = firstNonEmptyLine.trim().slice(0, 50)
      }
    }

    return {
      title: title || 'Untitled',
      author,
      description,
      language: this.detectLanguage(content),
    }
  }

  private splitIntoChapters(content: string, defaultTitle: string = 'Untitled'): ParsedChapter[] {
    const lines = content.split('\n')
    const chapters: ParsedChapter[] = []
    let currentChapterLines: string[] = []
    let currentChapterTitle = ''
    let chapterId = 0
    let foundFirstChapter = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const trimmedLine = line.trim()

      if (!trimmedLine) {
        currentChapterLines.push(line)
        continue
      }

      const isChapterTitle = this.isChapterTitle(trimmedLine)

      if (isChapterTitle && foundFirstChapter) {
        if (currentChapterLines.length > 0) {
          const chapterContent = currentChapterLines.join('\n').trim()
          if (chapterContent) {
            const paragraphs = this.parseParagraphs(chapterContent)
            chapters.push({
              id: chapterId++,
              title: currentChapterTitle || `Chapter ${chapterId}`,
              content: chapterContent,
              paragraphs,
              wordCount: this.countWords(paragraphs),
              charCount: chapterContent.length,
            })
          }
        }

        currentChapterTitle = trimmedLine
        currentChapterLines = []
      } else {
        if (isChapterTitle && !foundFirstChapter) {
          foundFirstChapter = true
          currentChapterTitle = trimmedLine
        }
        currentChapterLines.push(line)
      }
    }

    if (currentChapterLines.length > 0) {
      const chapterContent = currentChapterLines.join('\n').trim()
      if (chapterContent) {
        const paragraphs = this.parseParagraphs(chapterContent)
        chapters.push({
          id: chapterId++,
          title: currentChapterTitle || (chapters.length === 0 ? defaultTitle : `Chapter ${chapterId}`),
          content: chapterContent,
          paragraphs,
          wordCount: this.countWords(paragraphs),
          charCount: chapterContent.length,
        })
      }
    }

    if (chapters.length === 0) {
      const paragraphs = this.parseParagraphs(content)
      chapters.push({
        id: 0,
        title: defaultTitle,
        content: content.trim(),
        paragraphs,
        wordCount: this.countWords(paragraphs),
        charCount: content.length,
      })
    }

    return chapters
  }

  private isChapterTitle(line: string): boolean {
    if (line.length > 100) return false

    for (const { pattern } of CHAPTER_PATTERNS) {
      if (pattern.test(line)) {
        return true
      }
    }

    return false
  }

  private parseParagraphs(content: string): ParsedParagraph[] {
    const paragraphs: ParsedParagraph[] = []
    const lines = content.split('\n')
    let currentParagraphLines: string[] = []
    let paragraphId = 0

    const flushParagraph = () => {
      if (currentParagraphLines.length > 0) {
        const paragraphContent = currentParagraphLines.join(' ').trim()
        if (paragraphContent) {
          paragraphs.push({
            id: paragraphId++,
            type: this.detectParagraphType(paragraphContent),
            content: paragraphContent,
            segments: this.segmentText(paragraphContent),
          })
        }
        currentParagraphLines = []
      }
    }

    for (const line of lines) {
      const trimmedLine = line.trim()

      if (!trimmedLine) {
        flushParagraph()
      } else {
        currentParagraphLines.push(trimmedLine)
      }
    }

    flushParagraph()

    return paragraphs
  }

  private detectParagraphType(content: string): 'text' | 'dialogue' | 'quote' | 'empty' {
    const trimmed = content.trim()

    if (!trimmed) return 'empty'

    if (/^[""''「『].*[""''」』]$/.test(trimmed)) {
      return 'dialogue'
    }

    if (/^[\s]*[>┃│].*/.test(trimmed)) {
      return 'quote'
    }

    return 'text'
  }

  private segmentText(text: string): TextSegment[] {
    const segments: TextSegment[] = []
    const regex = /([a-zA-Z]+(?:[-'][a-zA-Z]+)*)|([\u4e00-\u9fa5]+)|(\s+)|([.,!?;:"'""''()\[\]{}«»「」『』—–…]+)|([^\s\w\u4e00-\u9fa5]+)/g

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

  private countWords(paragraphs: ParsedParagraph[]): number {
    let count = 0
    for (const paragraph of paragraphs) {
      for (const segment of paragraph.segments) {
        if (segment.type === 'word') {
          if (segment.isEnglish) {
            count++
          } else {
            count += segment.content.length
          }
        }
      }
    }
    return count
  }

  private detectLanguage(content: string): string {
    const sample = content.slice(0, 5000)
    const chineseChars = (sample.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishChars = (sample.match(/[a-zA-Z]/g) || []).length

    if (chineseChars > englishChars * 2) {
      return 'zh'
    } else if (englishChars > chineseChars * 2) {
      return 'en'
    }
    return 'mixed'
  }
}
