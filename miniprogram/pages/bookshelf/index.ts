import type { Book } from '../../types'
import { bookApi } from '../../services/book'

interface BookshelfData {
  books: Book[]
}

Page<BookshelfData>({
  data: {
    books: []
  },

  onLoad() {
    this.loadBooks()
  },

  onShow() {
    this.loadBooks()
  },

  async loadBooks() {
    try {
      const books = await bookApi.getList()
      this.setData({ books })
    } catch (e) {
      console.error('加载书籍列表失败', e)
    }
  },

  goToRead(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/bookshelf/read?id=${id}` })
  },

  importBook() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['txt', 'epub'],
      success: async (res) => {
        const file = res.tempFiles[0]
        wx.showLoading({ title: '导入中...' })
        try {
          await bookApi.import({ title: file.name, file: file.path })
          wx.hideLoading()
          wx.showToast({ title: '导入成功', icon: 'success' })
          this.loadBooks()
        } catch (e) {
          wx.hideLoading()
          wx.showToast({ title: '导入失败', icon: 'error' })
        }
      }
    })
  }
})
