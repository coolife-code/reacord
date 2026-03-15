import type { Article } from '../../types'
import { articleApi } from '../../services/article'
import { formatDate } from '../../utils/util'

interface DateItem {
  date: string
  day: string
  weekday: string
}

interface RecommendData {
  dateList: DateItem[]
  currentDate: string
  recommendations: Article[]
  aiSearchQuery: string
  aiSearching: boolean
}

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

Page<RecommendData>({
  data: {
    dateList: [],
    currentDate: '',
    recommendations: [],
    aiSearchQuery: '',
    aiSearching: false
  },

  onLoad() {
    this.initDateList()
    this.loadRecommendations()
  },

  initDateList() {
    const dateList: DateItem[] = []
    const today = new Date()
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      dateList.push({
        date: formatDate(date),
        day: String(date.getDate()),
        weekday: weekdays[date.getDay()]
      })
    }
    
    this.setData({
      dateList,
      currentDate: dateList[0].date
    })
  },

  selectDate(e: WechatMiniprogram.TouchEvent) {
    const date = e.currentTarget.dataset.date
    this.setData({ currentDate: date })
    this.loadRecommendations(date)
  },

  async loadRecommendations(date?: string) {
    try {
      const recommendations = await articleApi.getRecommend(date || this.data.currentDate)
      this.setData({ recommendations })
    } catch (e) {
      console.error('加载推荐失败', e)
    }
  },

  readArticle(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/library/article?id=${id}` })
  },

  async addToLibrary(e: WechatMiniprogram.TouchEvent) {
    const articleId = e.currentTarget.dataset.id
    console.log('Adding to library, articleId:', articleId)
    try {
      const result = await articleApi.addToLibrary(articleId)
      console.log('Add to library result:', result)
      wx.showToast({ title: '已加入文库', icon: 'success' })
    } catch (e) {
      console.error('Add to library error:', e)
      wx.showToast({ title: '添加失败', icon: 'error' })
    }
  },

  onAiSearchInput(e: WechatMiniprogram.Input) {
    this.setData({ aiSearchQuery: e.detail.value })
  },

  async performAiSearch() {
    const query = this.data.aiSearchQuery.trim()
    if (!query) {
      wx.showToast({ title: '请输入搜索内容', icon: 'none' })
      return
    }

    this.setData({ aiSearching: true })
    wx.showLoading({ title: 'AI搜索中...', mask: true })

    try {
      const result = await articleApi.searchRecommendations(query)
      wx.hideLoading()
      
      if (result.success && result.articles.length > 0) {
        this.setData({ 
          recommendations: result.articles,
          aiSearchQuery: ''
        })
        wx.showToast({ title: `找到${result.count}篇文章`, icon: 'success' })
      } else {
        wx.showToast({ title: '未找到相关文章', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      console.error('AI搜索失败', e)
      wx.showToast({ title: '搜索失败，请重试', icon: 'error' })
    } finally {
      this.setData({ aiSearching: false })
    }
  }
})
