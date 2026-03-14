import { Response } from 'express'
import { bookService } from '../services/BookService.js'
import { AuthRequest } from '../middlewares/auth.js'

export const getBooks = async (req: AuthRequest, res: Response) => {
  try {
    const books = await bookService.getBookList(req.userId!)
    res.json(
      books.map(b => ({
        id: b.id,
        user_id: b.id,
        title: b.title,
        author: b.author || undefined,
        cover: b.cover || undefined,
        format: b.format,
        progress: b.progress,
        total_words: b.totalWords,
        created_at: b.createdAt,
      }))
    )
  } catch (error) {
    console.error('Get books error:', error)
    res.status(500).json({ error: 'Failed to get books' })
  }
}

export const importBook = async (req: AuthRequest, res: Response) => {
  try {
    console.log('Import book - userId:', req.userId)
    
    if (!req.userId) {
      return res.status(401).json({ error: '未登录' })
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    const { title, author } = req.body
    const fileBuffer = req.file.buffer
    const originalName = req.file.originalname

    console.log('Import book - userId:', req.userId, 'file:', originalName)

    const result = await bookService.importBook(req.userId, fileBuffer, originalName, {
      title,
      author,
    })

    res.json({
      id: result.id,
      user_id: req.userId,
      title: result.title,
      author: result.author,
      cover: result.cover,
      format: result.format,
      total_chapters: result.totalChapters,
      total_words: result.totalWords,
      total_chars: result.totalChars,
      progress: 0,
      created_at: new Date(),
    })
  } catch (error) {
    console.error('Import book error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to import book' })
  }
}

export const getBook = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    const books = await bookService.getBookList(req.userId!)
    const book = books.find(b => b.id === bookId)

    if (!book) {
      return res.status(404).json({ error: 'Book not found' })
    }

    res.json({
      id: book.id,
      user_id: req.userId,
      title: book.title,
      author: book.author,
      cover: book.cover,
      format: book.format,
      progress: book.progress,
      total_words: book.totalWords,
      created_at: book.createdAt,
    })
  } catch (error) {
    console.error('Get book error:', error)
    res.status(500).json({ error: 'Failed to get book' })
  }
}

export const getBookChapters = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    const chapters = await bookService.getBookChapters(bookId, req.userId!)
    res.json({
      chapters: chapters.map(c => ({
        id: c.id,
        title: c.title,
        word_count: c.wordCount,
        char_count: c.charCount,
      })),
    })
  } catch (error) {
    console.error('Get book chapters error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to get chapters' })
  }
}

export const getBookContent = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    console.log('Get book content - bookId:', bookId, 'userId:', req.userId)
    
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    const chapterQuery = req.query.chapter
    const chunkQuery = req.query.chunk
    const chapterId = chapterQuery ? parseInt(Array.isArray(chapterQuery) ? String(chapterQuery[0]) : String(chapterQuery), 10) : undefined
    const chunkId = chunkQuery ? parseInt(Array.isArray(chunkQuery) ? String(chunkQuery[0]) : String(chunkQuery), 10) : undefined
    console.log('Get book content - chapterId:', chapterId, 'chunkId:', chunkId)

    const content = await bookService.getBookContent(bookId, req.userId!, chapterId, chunkId)
    console.log('Get book content - success, paragraphs:', content.paragraphs.length)
    res.json(content)
  } catch (error) {
    console.error('Get book content error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to get content' })
  }
}

export const updateProgress = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    const { chapter_id, paragraph_id, char_offset, percentage } = req.body

    await bookService.updateReadingProgress(bookId, req.userId!, {
      chapterId: chapter_id,
      paragraphId: paragraph_id || 0,
      charOffset: char_offset || 0,
      percentage: percentage || 0,
    })

    res.json({ success: true })
  } catch (error) {
    console.error('Update progress error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to update progress' })
  }
}

export const getProgress = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    const progress = await bookService.getReadingProgress(bookId, req.userId!)
    if (!progress) {
      return res.json({
        chapter_id: 0,
        paragraph_id: 0,
        char_offset: 0,
        percentage: 0,
      })
    }

    res.json({
      chapter_id: progress.chapterId,
      paragraph_id: progress.paragraphId,
      char_offset: progress.charOffset,
      percentage: progress.percentage,
    })
  } catch (error) {
    console.error('Get progress error:', error)
    res.status(500).json({ error: 'Failed to get progress' })
  }
}

export const deleteBook = async (req: AuthRequest, res: Response) => {
  try {
    const idParam = req.params.id
    const bookId = parseInt(Array.isArray(idParam) ? idParam[0] : idParam)
    if (isNaN(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' })
    }

    await bookService.deleteBook(bookId, req.userId!)
    res.json({ success: true })
  } catch (error) {
    console.error('Delete book error:', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to delete book' })
  }
}
