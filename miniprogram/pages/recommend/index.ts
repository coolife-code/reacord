import type { Article } from '../../types'
import { articleApi } from '../../services/article'
import { formatDate } from '../../utils/util'

interface DateItem {
  id: string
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
  scrollIntoView: string
  pickerDate: string
  pickerEndDate: string
  calendarVisible: boolean
  articleDates: string[]
}

const weekdays = ['日', '一', '二', '三', '四', '五', '六']
const DATE_BATCH_SIZE = 14

const toDateId = (date: string) => `date-${date.replace(/-/g, '')}`

const createDateItem = (date: Date): DateItem => {
  const dateString = formatDate(date)
  return {
    date: dateString,
    id: toDateId(dateString),
    day: String(date.getDate()),
    weekday: weekdays[date.getDay()]
  }
}

const parseDate = (date: string) => {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

Page<RecommendData>({
  data: {
    dateList: [],
    currentDate: '',
    recommendations: [],
    aiSearchQuery: '',
    aiSearching: false,
    scrollIntoView: '',
    pickerDate: '',
    pickerEndDate: formatDate(new Date()),
    calendarVisible: false,
    articleDates: []
  },

  onLoad() {
    this.initDateList()
    this.loadRecommendations()
    this.loadArticleDates()
  },

  initDateList() {
    const today = new Date()
    const dateList: DateItem[] = []
    for (let i = 0; i < DATE_BATCH_SIZE; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() - i)
      dateList.push(createDateItem(date))
    }
    const currentDate = dateList[0].date
    this.setData({
      dateList,
      currentDate,
      pickerDate: currentDate,
      scrollIntoView: toDateId(currentDate)
    })
  },

  async loadArticleDates() {
    try {
      const dates = await articleApi.getArticleDates()
      this.setData({ articleDates: dates })
    } catch (e) {
      console.error('加载文章日期失败', e)
    }
  },

  selectDate(e: WechatMiniprogram.TouchEvent) {
    const date = e.currentTarget.dataset.date
    this.setData({
      currentDate: date,
      pickerDate: date,
      scrollIntoView: toDateId(date)
    })
    this.loadRecommendations(date)
  },

  onDateBarReachEnd() {
    const dateList = [...this.data.dateList]
    if (!dateList.length) {
      return
    }
    const oldestDate = parseDate(dateList[dateList.length - 1].date)
    for (let i = 1; i <= DATE_BATCH_SIZE; i++) {
      const nextDate = new Date(oldestDate)
      nextDate.setDate(oldestDate.getDate() - i)
      dateList.push(createDateItem(nextDate))
    }
    this.setData({ dateList })
  },

  openCalendar() {
    this.setData({ calendarVisible: true })
  },

  closeCalendar() {
    this.setData({ calendarVisible: false })
  },

  onCalendarSelect(e: WechatMiniprogram.CustomEvent) {
    const { date } = e.detail
    this.ensureDateInList(date)
    this.setData({
      currentDate: date,
      pickerDate: date,
      scrollIntoView: toDateId(date)
    })
    this.loadRecommendations(date)
  },

  ensureDateInList(targetDate: string) {
    const dateList = [...this.data.dateList]
    if (!dateList.length || dateList.some(item => item.date === targetDate)) {
      return
    }
    const target = parseDate(targetDate)
    const newest = parseDate(dateList[0].date)
    const oldest = parseDate(dateList[dateList.length - 1].date)
    if (target > newest) {
      const prependList: DateItem[] = []
      const cursor = new Date(target)
      while (cursor > newest) {
        prependList.push(createDateItem(cursor))
        cursor.setDate(cursor.getDate() - 1)
      }
      dateList.unshift(...prependList)
      this.setData({ dateList })
      return
    }
    if (target < oldest) {
      const appendList: DateItem[] = []
      const cursor = new Date(oldest)
      cursor.setDate(cursor.getDate() - 1)
      while (cursor >= target) {
        appendList.push(createDateItem(cursor))
        cursor.setDate(cursor.getDate() - 1)
      }
      dateList.push(...appendList)
      this.setData({ dateList })
    }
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
