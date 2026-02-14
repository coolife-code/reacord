import type { Article } from '../../types'
import { articleApi } from '../../services/article'
import { formatDate } from '../../utils/util'

interface LibraryIndexData {
  articles: Article[]
  keyword: string
  showImport: boolean
  importUrl: string
  importing: boolean
  page: number
  hasMore: boolean
}

Page<LibraryIndexData>({
  data: {
    articles: [],
    keyword: '',
    showImport: false,
    importUrl: '',
    importing: false,
    page: 1,
    hasMore: true
  },

  onLoad() {
    this.loadArticles()
  },

  onShow() {
    this.loadArticles()
  },

  async loadArticles() {
    try {
      const res = await articleApi.getList({ page: 1, keyword: this.data.keyword })
      const articles = (res.list || []).map(article => ({
        ...article,
        created_at: formatDate(article.created_at)
      }))
      this.setData({ articles, page: 1, hasMore: (res.total || 0) > articles.length })
    } catch (e) {
      console.error('加载文章列表失败', e)
    }
  },

  onSearch(e: WechatMiniprogram.Input) {
    this.setData({ keyword: e.detail.value })
    this.loadArticles()
  },

  goToArticle(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/library/article?id=${id}` })
  },

  onArticleLongPress(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title
    
    wx.showActionSheet({
      itemList: ['删除文章'],
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.showModal({
            title: '删除文章',
            content: `确定要删除"${title.substring(0, 20)}${title.length > 20 ? '...' : ''}"吗？`,
            success: async (modalRes) => {
              if (modalRes.confirm) {
                try {
                  await articleApi.delete(id)
                  wx.showToast({ title: '删除成功', icon: 'success' })
                  this.loadArticles()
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

  showImportModal() {
    this.setData({ showImport: true, importUrl: '' })
  },

  hideImportModal() {
    this.setData({ showImport: false, importUrl: '' })
  },

  stopPropagation() {},

  onImportInput(e: WechatMiniprogram.Input) {
    this.setData({ importUrl: e.detail.value })
  },

  async importArticle() {
    if (!this.data.importUrl) {
      wx.showToast({ title: '请输入链接', icon: 'none' })
      return
    }

    this.setData({ importing: true })
    try {
      await articleApi.import(this.data.importUrl)
      wx.showToast({ title: '导入成功', icon: 'success' })
      this.hideImportModal()
      this.loadArticles()
    } catch (e) {
      wx.showToast({ title: '导入失败', icon: 'error' })
    } finally {
      this.setData({ importing: false })
    }
  },

  onReachBottom() {
    if (!this.data.hasMore) return
    this.loadMoreArticles()
  },

  async loadMoreArticles() {
    const nextPage = this.data.page + 1
    try {
      const res = await articleApi.getList({ page: nextPage, keyword: this.data.keyword })
      const newArticles = (res.list || []).map(article => ({
        ...article,
        created_at: formatDate(article.created_at)
      }))
      this.setData({
        articles: [...this.data.articles, ...newArticles],
        page: nextPage,
        hasMore: (res.total || 0) > this.data.articles.length + newArticles.length
      })
    } catch (e) {
      console.error('加载更多失败', e)
    }
  },

  onPullDownRefresh() {
    this.loadArticles().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
