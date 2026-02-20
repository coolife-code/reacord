import { ParsedChapter, ParsedParagraph, ParsedBook } from './parsers/BookParser.js'

export interface ContentChunk {
  id: number
  chapterId: number
  startParagraph: number
  endParagraph: number
  paragraphs: ParsedParagraph[]
  wordCount: number
  charCount: number
}

export interface ChapterChunks {
  chapterId: number
  chapterTitle: string
  chunks: ContentChunk[]
  totalChunks: number
}

export interface ChunkConfig {
  targetChunkSize: number
  minChunkSize: number
  maxChunkSize: number
  paragraphPriority: boolean
}

const DEFAULT_CHUNK_CONFIG: ChunkConfig = {
  targetChunkSize: 3000,
  minChunkSize: 1000,
  maxChunkSize: 5000,
  paragraphPriority: true,
}

export class ChunkGenerator {
  private config: ChunkConfig

  constructor(config: Partial<ChunkConfig> = {}) {
    this.config = { ...DEFAULT_CHUNK_CONFIG, ...config }
  }

  generateChunks(chapters: ParsedChapter[]): ChapterChunks[] {
    return chapters.map(chapter => this.chunkChapter(chapter))
  }

  private chunkChapter(chapter: ParsedChapter): ChapterChunks {
    const chunks: ContentChunk[] = []
    const paragraphs = chapter.paragraphs

    if (paragraphs.length === 0) {
      return {
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        chunks: [],
        totalChunks: 0,
      }
    }

    let currentChunkParagraphs: ParsedParagraph[] = []
    let currentChunkSize = 0
    let chunkId = 0
    let startParagraph = 0

    const flushChunk = (endParagraphIndex: number) => {
      if (currentChunkParagraphs.length > 0) {
        const wordCount = currentChunkParagraphs.reduce(
          (sum, p) =>
            sum +
            p.segments.filter(s => s.type === 'word').reduce((wSum, s) => wSum + (s.isEnglish ? 1 : s.content.length), 0),
          0
        )

        const charCount = currentChunkParagraphs.reduce((sum, p) => sum + p.content.length, 0)

        chunks.push({
          id: chunkId++,
          chapterId: chapter.id,
          startParagraph,
          endParagraph: endParagraphIndex - 1,
          paragraphs: [...currentChunkParagraphs],
          wordCount,
          charCount,
        })

        currentChunkParagraphs = []
        currentChunkSize = 0
      }
    }

    for (let i = 0; i < paragraphs.length; i++) {
      const paragraph = paragraphs[i]
      const paragraphSize = paragraph.content.length

      if (this.config.paragraphPriority) {
        if (
          currentChunkSize > 0 &&
          currentChunkSize + paragraphSize > this.config.maxChunkSize &&
          currentChunkSize >= this.config.minChunkSize
        ) {
          flushChunk(i)
          startParagraph = i
        }

        currentChunkParagraphs.push(paragraph)
        currentChunkSize += paragraphSize

        if (currentChunkSize >= this.config.targetChunkSize) {
          flushChunk(i + 1)
          startParagraph = i + 1
        }
      } else {
        currentChunkParagraphs.push(paragraph)
        currentChunkSize += paragraphSize

        if (currentChunkSize >= this.config.targetChunkSize) {
          flushChunk(i + 1)
          startParagraph = i + 1
        }
      }
    }

    flushChunk(paragraphs.length)

    if (chunks.length === 0 && paragraphs.length > 0) {
      const wordCount = paragraphs.reduce(
        (sum, p) =>
          sum +
          p.segments.filter(s => s.type === 'word').reduce((wSum, s) => wSum + (s.isEnglish ? 1 : s.content.length), 0),
        0
      )

      const charCount = paragraphs.reduce((sum, p) => sum + p.content.length, 0)

      chunks.push({
        id: 0,
        chapterId: chapter.id,
        startParagraph: 0,
        endParagraph: paragraphs.length - 1,
        paragraphs: [...paragraphs],
        wordCount,
        charCount,
      })
    }

    return {
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      chunks,
      totalChunks: chunks.length,
    }
  }

  getChunk(chapterChunks: ChapterChunks[], chapterId: number, chunkId: number): ContentChunk | null {
    const chapter = chapterChunks.find(c => c.chapterId === chapterId)
    if (!chapter) return null

    return chapter.chunks.find(c => c.id === chunkId) || null
  }

  getChunkByParagraph(
    chapterChunks: ChapterChunks[],
    chapterId: number,
    paragraphId: number
  ): ContentChunk | null {
    const chapter = chapterChunks.find(c => c.chapterId === chapterId)
    if (!chapter) return null

    return (
      chapter.chunks.find(c => c.startParagraph <= paragraphId && c.endParagraph >= paragraphId) ||
      null
    )
  }

  getTotalChunks(chapterChunks: ChapterChunks[]): number {
    return chapterChunks.reduce((sum, c) => sum + c.chunks.length, 0)
  }

  getChunkIndex(chapterChunks: ChapterChunks[], chapterId: number, chunkId: number): number {
    let index = 0
    for (const chapter of chapterChunks) {
      if (chapter.chapterId === chapterId) {
        const chunkIndex = chapter.chunks.findIndex(c => c.id === chunkId)
        return chunkIndex >= 0 ? index + chunkIndex : -1
      }
      index += chapter.chunks.length
    }
    return -1
  }

  getChunkByGlobalIndex(chapterChunks: ChapterChunks[], globalIndex: number): ContentChunk | null {
    let currentIndex = 0
    for (const chapter of chapterChunks) {
      if (globalIndex < currentIndex + chapter.chunks.length) {
        const chunkIndex = globalIndex - currentIndex
        return chapter.chunks[chunkIndex] || null
      }
      currentIndex += chapter.chunks.length
    }
    return null
  }

  calculateProgress(chapterChunks: ChapterChunks[], currentChapterId: number, currentChunkId: number): number {
    const totalChunks = this.getTotalChunks(chapterChunks)
    if (totalChunks === 0) return 0

    const currentGlobalIndex = this.getChunkIndex(chapterChunks, currentChapterId, currentChunkId)
    if (currentGlobalIndex < 0) return 0

    return Math.round((currentGlobalIndex / totalChunks) * 100)
  }

  getNextChunk(chapterChunks: ChapterChunks[], currentChapterId: number, currentChunkId: number): ContentChunk | null {
    const chapter = chapterChunks.find(c => c.chapterId === currentChapterId)
    if (!chapter) return null

    const currentChunkIndex = chapter.chunks.findIndex(c => c.id === currentChunkId)
    if (currentChunkIndex < 0) return null

    if (currentChunkIndex < chapter.chunks.length - 1) {
      return chapter.chunks[currentChunkIndex + 1]
    }

    const currentChapterIndex = chapterChunks.findIndex(c => c.chapterId === currentChapterId)
    if (currentChapterIndex < chapterChunks.length - 1) {
      const nextChapter = chapterChunks[currentChapterIndex + 1]
      return nextChapter.chunks[0] || null
    }

    return null
  }

  getPreviousChunk(
    chapterChunks: ChapterChunks[],
    currentChapterId: number,
    currentChunkId: number
  ): ContentChunk | null {
    const chapter = chapterChunks.find(c => c.chapterId === currentChapterId)
    if (!chapter) return null

    const currentChunkIndex = chapter.chunks.findIndex(c => c.id === currentChunkId)
    if (currentChunkIndex < 0) return null

    if (currentChunkIndex > 0) {
      return chapter.chunks[currentChunkIndex - 1]
    }

    const currentChapterIndex = chapterChunks.findIndex(c => c.chapterId === currentChapterId)
    if (currentChapterIndex > 0) {
      const prevChapter = chapterChunks[currentChapterIndex - 1]
      return prevChapter.chunks[prevChapter.chunks.length - 1] || null
    }

    return null
  }
}

export function generateChunksFromBook(book: ParsedBook, config?: Partial<ChunkConfig>): ChapterChunks[] {
  const generator = new ChunkGenerator(config)
  return generator.generateChunks(book.chapters)
}

export function estimateReadingTime(wordCount: number, wordsPerMinute: number = 200): number {
  return Math.ceil(wordCount / wordsPerMinute)
}

export function formatReadingTime(minutes: number): string {
  if (minutes < 1) {
    return 'Less than 1 minute'
  } else if (minutes < 60) {
    return `${minutes} min`
  } else {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    if (remainingMinutes === 0) {
      return `${hours} hr`
    }
    return `${hours} hr ${remainingMinutes} min`
  }
}
