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
}

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

Page<RecommendData>({
  data: {
    dateList: [],
    currentDate: '',
    recommendations: []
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
  }
})
