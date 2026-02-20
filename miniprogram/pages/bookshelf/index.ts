import type { Book } from '../../types'
import { ebookService } from '../../services/ebook'

interface BookshelfData {
  books: Book[]
  isLoading: boolean
}

Page<BookshelfData>({
  data: {
    books: [],
    isLoading: false,
  },

  onLoad() {
    this.loadBooks()
  },

  onShow() {
    this.loadBooks()
  },

  onPullDownRefresh() {
    this.loadBooks().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadBooks() {
    try {
      this.setData({ isLoading: true })
      const books = await ebookService.getList(true)
      this.setData({ books })
    } catch (e) {
      console.error('加载书籍列表失败', e)
      wx.showToast({ title: '加载失败', icon: 'error' })
    } finally {
      this.setData({ isLoading: false })
    }
  },

  goToRead(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/bookshelf/read?id=${id}` })
  },

  onBookLongPress(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title

    wx.showActionSheet({
      itemList: ['删除书籍'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showModal({
            title: '删除书籍',
            content: `确定要删除"${title.substring(0, 20)}${title.length > 20 ? '...' : ''}"吗？`,
            success: async (modalRes) => {
              if (modalRes.confirm) {
                try {
                  await ebookService.deleteBook(id)
                  wx.showToast({ title: '删除成功', icon: 'success' })
                  this.loadBooks()
                } catch (e) {
                  wx.showToast({ title: '删除失败', icon: 'error' })
                }
              }
            },
          })
        }
      },
    })
  },

  importBook() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['txt', 'epub'],
      success: async (res) => {
        const file = res.tempFiles[0]
        const isEpub = file.name.toLowerCase().endsWith('.epub')
        wx.showLoading({ title: isEpub ? '解析 EPUB 中...' : '导入中...' })
        try {
          const result = await ebookService.importBook(file.path, {
            title: file.name.replace(/\.(txt|epub)$/i, ''),
          })
          wx.hideLoading()
          wx.showToast({ title: '导入成功', icon: 'success' })
          this.loadBooks()

          wx.navigateTo({ url: `/pages/bookshelf/read?id=${result.id}` })
        } catch (e) {
          wx.hideLoading()
          wx.showToast({
            title: e instanceof Error ? e.message : '导入失败',
            icon: 'error',
          })
        }
      },
      fail: () => {
        // User cancelled
      },
    })
  },
})
