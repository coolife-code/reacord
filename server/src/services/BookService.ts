import { prisma } from '../utils/db.js'
import { ParserFactory, ParsedBook } from './parsers/BookParser.js'
import { ContentChunk } from './ChunkGenerator.js'
import { TxtParser } from './parsers/TxtParser.js'
import { EpubParser } from './parsers/EpubParser.js'
import { ChunkGenerator, ChapterChunks } from './ChunkGenerator.js'

ParserFactory.register(new TxtParser())
ParserFactory.register(new EpubParser())

export interface ImportBookResult {
  id: number
  title: string
  author?: string
  cover?: string
  format: string
  totalChapters: number
  totalWords: number
  totalChars: number
}

export interface ChapterInfo {
  id: number
  title: string
  wordCount: number
  charCount: number
}

export interface ContentChunkResponse {
  chunkId: number
  chapterId: number
  chapterTitle: string
  hasMore: boolean
  nextChunkId?: number
  nextChapterId?: number
  paragraphs: Array<{
    id: number
    type: string
    content: string
    segments: Array<{
      type: string
      content: string
      isEnglish: boolean
    }>
  }>
}

export interface ReadingProgress {
  chapterId: number
  paragraphId: number
  charOffset: number
  percentage: number
}

class BookService {
  private chunkCache: Map<string, ChapterChunks[]> = new Map()
  private readonly CACHE_TTL = 30 * 60 * 1000 // 30 minutes

  async importBook(
    userId: number,
    fileBuffer: Buffer,
    originalName: string,
    metadata?: { title?: string; author?: string }
  ): Promise<ImportBookResult> {
    console.log('Import book - file size:', fileBuffer.length, 'originalName:', originalName)
    
    const parser = ParserFactory.getParser(fileBuffer)
    console.log('Import book - parser found:', parser?.format || 'none')
    
    if (!parser) {
      throw new Error('Unsupported file format')
    }

    console.log('Import book - parsing...')
    const parsedBook = await parser.parse(fileBuffer, { detectEncoding: true })
    console.log('Import book - parsed:', {
      title: parsedBook.title,
      author: parsedBook.author,
      chapters: parsedBook.chapters.length,
      totalWords: parsedBook.totalWords,
    })

    if (metadata?.title) {
      parsedBook.title = metadata.title
    }
    if (metadata?.author) {
      parsedBook.author = metadata.author
    }

    // 检查用户是否存在
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new Error('User not found')
    }

    const book = await prisma.book.create({
      data: {
        userId,
        title: parsedBook.title,
        author: parsedBook.author,
        format: parsedBook.format,
        totalWords: parsedBook.totalWords,
        totalChars: parsedBook.totalChars,
        progress: 0,
      },
    })

    for (let i = 0; i < parsedBook.chapters.length; i++) {
      const chapter = parsedBook.chapters[i]
      await prisma.bookChapter.create({
        data: {
          bookId: book.id,
          chapterIndex: i,
          title: chapter.title,
          wordCount: chapter.wordCount,
          charCount: chapter.charCount,
          content: JSON.stringify(chapter.paragraphs),
        },
      })
    }

    const chunkGenerator = new ChunkGenerator()
    const chapterChunks = chunkGenerator.generateChunks(parsedBook.chapters)
    this.chunkCache.set(`book:${book.id}`, chapterChunks)

    return {
      id: book.id,
      title: book.title,
      author: book.author || undefined,
      format: book.format,
      totalChapters: parsedBook.chapters.length,
      totalWords: parsedBook.totalWords,
      totalChars: parsedBook.totalChars,
    }
  }

  async getBookChapters(bookId: number, userId: number): Promise<ChapterInfo[]> {
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    })

    if (!book) {
      throw new Error('Book not found')
    }

    const chapters = await prisma.bookChapter.findMany({
      where: { bookId },
      orderBy: { chapterIndex: 'asc' },
      select: {
        id: true,
        title: true,
        wordCount: true,
        charCount: true,
      },
    })

    return chapters.map(c => ({
      id: c.id,
      title: c.title,
      wordCount: c.wordCount,
      charCount: c.charCount,
    }))
  }

  async getBookContent(
    bookId: number,
    userId: number,
    chapterId?: number,
    chunkId?: number
  ): Promise<ContentChunkResponse> {
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    })

    if (!book) {
      throw new Error('Book not found')
    }

    let chapterChunks = this.chunkCache.get(`book:${bookId}`)
    if (!chapterChunks) {
      const chapters = await prisma.bookChapter.findMany({
        where: { bookId },
        orderBy: { chapterIndex: 'asc' },
      })

      const parsedChapters = chapters.map(c => ({
        id: c.id,
        title: c.title,
        content: c.content,
        paragraphs: JSON.parse(c.content),
        wordCount: c.wordCount,
        charCount: c.charCount,
      }))

      const chunkGenerator = new ChunkGenerator()
      chapterChunks = chunkGenerator.generateChunks(parsedChapters)
      this.chunkCache.set(`book:${bookId}`, chapterChunks)
    }

    let targetChunk: ContentChunk | null = null
    let chapterTitle = ''

    // 如果 chapterId 为 undefined 或 0，都视为从第一章开始
    const effectiveChapterId = chapterId && chapterId > 0 ? chapterId : undefined
    const effectiveChunkId = chunkId !== undefined ? chunkId : 0

    if (effectiveChapterId !== undefined) {
      for (const chapter of chapterChunks) {
        if (chapter.chapterId === effectiveChapterId) {
          chapterTitle = chapter.chapterTitle
          targetChunk = chapter.chunks.find(c => c.id === effectiveChunkId) || null
          break
        }
      }
    }

    if (!targetChunk) {
      const firstChapter = chapterChunks[0]
      if (firstChapter && firstChapter.chunks.length > 0) {
        targetChunk = firstChapter.chunks[0]
        chapterTitle = firstChapter.chapterTitle
      }
    }

    if (!targetChunk) {
      throw new Error('No content available')
    }

    const chunkGenerator = new ChunkGenerator()
    const nextChunk = chunkGenerator.getNextChunk(
      chapterChunks,
      targetChunk.chapterId,
      targetChunk.id
    )

    return {
      chunkId: targetChunk.id,
      chapterId: targetChunk.chapterId,
      chapterTitle,
      hasMore: nextChunk !== null,
      nextChunkId: nextChunk?.id,
      nextChapterId: nextChunk?.chapterId,
      paragraphs: targetChunk.paragraphs.map((p: any) => ({
        id: p.id,
        type: p.type,
        content: p.content,
        segments: p.segments.map((s: any) => ({
          type: s.type,
          content: s.content,
          isEnglish: s.isEnglish,
        })),
      })),
    }
  }

  async updateReadingProgress(
    bookId: number,
    userId: number,
    progress: ReadingProgress
  ): Promise<void> {
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    })

    if (!book) {
      throw new Error('Book not found')
    }

    await prisma.bookReadingProgress.upsert({
      where: { bookId },
      create: {
        userId,
        bookId,
        chapterId: progress.chapterId,
        paragraphId: progress.paragraphId,
        charOffset: progress.charOffset,
        percentage: progress.percentage,
      },
      update: {
        chapterId: progress.chapterId,
        paragraphId: progress.paragraphId,
        charOffset: progress.charOffset,
        percentage: progress.percentage,
      },
    })

    await prisma.book.update({
      where: { id: bookId },
      data: { progress: progress.percentage },
    })
  }

  async getReadingProgress(bookId: number, userId: number): Promise<ReadingProgress | null> {
    const progress = await prisma.bookReadingProgress.findFirst({
      where: { bookId, userId },
    })

    if (!progress) {
      return null
    }

    return {
      chapterId: progress.chapterId,
      paragraphId: progress.paragraphId,
      charOffset: progress.charOffset,
      percentage: progress.percentage,
    }
  }

  async getBookList(userId: number): Promise<
    Array<{
      id: number
      title: string
      author?: string
      cover?: string
      format: string
      progress: number
      totalWords: number
      createdAt: Date
    }>
  > {
    const books = await prisma.book.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        author: true,
        cover: true,
        format: true,
        progress: true,
        totalWords: true,
        createdAt: true,
      },
    })

    return books.map(b => ({
      id: b.id,
      title: b.title,
      author: b.author || undefined,
      cover: b.cover || undefined,
      format: b.format,
      progress: b.progress,
      totalWords: b.totalWords,
      createdAt: b.createdAt,
    }))
  }

  async deleteBook(bookId: number, userId: number): Promise<void> {
    const book = await prisma.book.findFirst({
      where: { id: bookId, userId },
    })

    if (!book) {
      throw new Error('Book not found')
    }

    await prisma.book.delete({
      where: { id: bookId },
    })

    this.chunkCache.delete(`book:${bookId}`)
  }

  clearCache(): void {
    this.chunkCache.clear()
  }
}

export const bookService = new BookService()
