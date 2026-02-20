import { Router } from 'express'
import multer from 'multer'
import {
  getBooks,
  getBook,
  importBook,
  getBookChapters,
  getBookContent,
  updateProgress,
  getProgress,
  deleteBook,
} from '../controllers/book.js'
import { auth } from '../middlewares/auth.js'

const router = Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['text/plain', 'application/epub+zip']
    if (allowedTypes.includes(file.mimetype) || 
        file.originalname.endsWith('.txt') ||
        file.originalname.endsWith('.epub')) {
      cb(null, true)
    } else {
      cb(new Error('Only .txt and .epub files are allowed'))
    }
  },
})

router.get('/', auth, getBooks)
router.get('/:id', auth, getBook)
router.post('/import', auth, upload.single('file'), importBook)
router.get('/:id/chapters', auth, getBookChapters)
router.get('/:id/content', auth, getBookContent)
router.get('/:id/progress', auth, getProgress)
router.put('/:id/progress', auth, updateProgress)
router.delete('/:id', auth, deleteBook)

export default router
