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
