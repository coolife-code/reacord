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
                  await bookApi.delete(id)
                  wx.showToast({ title: '删除成功', icon: 'success' })
                  this.loadBooks()
                } catch (e) {
                  wx.showToast({ title: '删除失败', icon: 'error' })
                }
              }
            }
          })
        }
      }
    })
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
