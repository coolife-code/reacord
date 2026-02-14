import type { Recommendation } from '../../types'
import { recommendApi } from '../../services/recommend'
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
  recommendations: Recommendation[]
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
      const recommendations = await recommendApi.getDailyRecommend(date || this.data.currentDate)
      this.setData({ recommendations })
    } catch (e) {
      console.error('加载推荐失败', e)
    }
  },

  readArticle(e: WechatMiniprogram.TouchEvent) {
    const url = e.currentTarget.dataset.url
    wx.navigateTo({ url: `/pages/library/article?url=${encodeURIComponent(url)}` })
  },

  async addToLibrary(e: WechatMiniprogram.TouchEvent) {
    const item = e.currentTarget.dataset.item as Recommendation
    try {
      await articleApi.import(item.url, item.title)
      wx.showToast({ title: '已加入文库', icon: 'success' })
    } catch (e) {
      wx.showToast({ title: '添加失败', icon: 'error' })
    }
  }
})
