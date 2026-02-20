export interface BookMetadata {
  title: string
  author?: string
  description?: string
  cover?: string
  language?: string
}

export interface TextSegment {
  type: 'word' | 'punctuation' | 'whitespace' | 'newline'
  content: string
  isEnglish: boolean
}

export interface ParsedParagraph {
  id: number
  type: 'text' | 'dialogue' | 'quote' | 'empty'
  content: string
  segments: TextSegment[]
}

export interface ParsedChapter {
  id: number
  title: string
  content: string
  paragraphs: ParsedParagraph[]
  wordCount: number
  charCount: number
}

export interface ParsedBook {
  title: string
  author?: string
  description?: string
  cover?: string
  language?: string
  format: string
  chapters: ParsedChapter[]
  totalWords: number
  totalChars: number
  metadata: BookMetadata
}

export interface ParseOptions {
  encoding?: string
  detectEncoding?: boolean
  extractMetadata?: boolean
}

export abstract class BookParser {
  abstract readonly format: string
  abstract readonly supportedExtensions: string[]

  abstract parse(fileBuffer: Buffer, options?: ParseOptions): Promise<ParsedBook>
  abstract detectFormat(fileBuffer: Buffer): boolean
  abstract extractMetadata(fileBuffer: Buffer, encoding?: string): Promise<BookMetadata>

  protected detectEncoding(buffer: Buffer): string {
    if (buffer.length < 2) return 'utf-8'

    const bom = buffer.slice(0, 3)
    if (bom[0] === 0xEF && bom[1] === 0xBB && bom[2] === 0xBF) {
      return 'utf-8'
    }
    if (bom[0] === 0xFF && bom[1] === 0xFE) {
      return 'utf-16le'
    }
    if (bom[0] === 0xFE && bom[1] === 0xFF) {
      return 'utf-16be'
    }

    let utf8Score = 0
    let gbkScore = 0

    for (let i = 0; i < Math.min(buffer.length, 1000); i++) {
      const byte = buffer[i]

      if (byte >= 0x00 && byte <= 0x7F) {
        utf8Score++
        gbkScore++
      } else if (byte >= 0xC0 && byte <= 0xDF) {
        if (i + 1 < buffer.length && buffer[i + 1] >= 0x80 && buffer[i + 1] <= 0xBF) {
          utf8Score += 2
          i++
        }
      } else if (byte >= 0x81 && byte <= 0xFE) {
        if (i + 1 < buffer.length && buffer[i + 1] >= 0x40 && buffer[i + 1] <= 0xFE) {
          gbkScore += 2
          i++
        }
      }
    }

    return utf8Score >= gbkScore ? 'utf-8' : 'gbk'
  }

  protected decodeBuffer(buffer: Buffer, encoding: string): string {
    try {
      if (encoding === 'utf-8') {
        const bom = buffer.slice(0, 3)
        if (bom[0] === 0xEF && bom[1] === 0xBB && bom[2] === 0xBF) {
          return buffer.slice(3).toString('utf-8')
        }
        return buffer.toString('utf-8')
      }

      const iconv = require('iconv-lite')
      return iconv.decode(buffer, encoding)
    } catch (error) {
      console.warn(`Failed to decode with ${encoding}, falling back to utf-8`)
      return buffer.toString('utf-8')
    }
  }
}

export class ParserFactory {
  private static parsers: BookParser[] = []

  static register(parser: BookParser): void {
    ParserFactory.parsers.push(parser)
  }

  static getParser(fileBuffer: Buffer): BookParser | null {
    console.log('ParserFactory - Looking for parser, file buffer length:', fileBuffer.length)
    console.log('ParserFactory - Available parsers:', ParserFactory.parsers.map(p => p.format))
    
    for (const parser of ParserFactory.parsers) {
      const detected = parser.detectFormat(fileBuffer)
      console.log(`ParserFactory - ${parser.format} detectFormat:`, detected)
      if (detected) {
        return parser
      }
    }
    return null
  }

  static getParserByExtension(extension: string): BookParser | null {
    const ext = extension.toLowerCase().replace(/^\./, '')
    return (
      ParserFactory.parsers.find(parser => parser.supportedExtensions.includes(ext)) || null
    )
  }

  static getAllParsers(): BookParser[] {
    return [...ParserFactory.parsers]
  }
}
