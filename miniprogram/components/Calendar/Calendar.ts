Component({
  properties: {
    visible: {
      type: Boolean,
      value: false
    },
    selectedDate: {
      type: String,
      value: ''
    },
    articleDates: {
      type: Array,
      value: []
    }
  },

  data: {
    year: 2024,
    month: 1,
    weekdays: ['日', '一', '二', '三', '四', '五', '六'],
    days: [] as Array<{
      date: string;
      day: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      hasArticle: boolean;
    }>
  },

  observers: {
    'visible, articleDates': function(visible: boolean, articleDates: string[]) {
      if (visible) {
        const today = new Date()
        this.setData({
          year: today.getFullYear(),
          month: today.getMonth() + 1
        })
        this.generateDays()
      }
    }
  },

  methods: {
    stopPropagation() {},

    onClose() {
      this.triggerEvent('close')
    },

    generateDays() {
      const { year, month } = this.data
      const articleDates = this.properties.articleDates as string[]
      const articleSet = new Set(articleDates)

      const firstDay = new Date(year, month - 1, 1)
      const lastDay = new Date(year, month, 0)
      const startWeekday = firstDay.getDay()
      const daysInMonth = lastDay.getDate()

      const today = new Date()
      const todayStr = this.formatDate(today)

      const days: Array<{
        date: string;
        day: number;
        isCurrentMonth: boolean;
        isToday: boolean;
        hasArticle: boolean;
      }> = []

      const prevMonthLastDay = new Date(year, month - 1, 0).getDate()
      for (let i = startWeekday - 1; i >= 0; i--) {
        const day = prevMonthLastDay - i
        const date = this.formatDate(new Date(year, month - 2, day))
        days.push({
          date,
          day,
          isCurrentMonth: false,
          isToday: false,
          hasArticle: articleSet.has(date)
        })
      }

      for (let day = 1; day <= daysInMonth; day++) {
        const date = this.formatDate(new Date(year, month - 1, day))
        days.push({
          date,
          day,
          isCurrentMonth: true,
          isToday: date === todayStr,
          hasArticle: articleSet.has(date)
        })
      }

      const remainingDays = 42 - days.length
      for (let day = 1; day <= remainingDays; day++) {
        const date = this.formatDate(new Date(year, month, day))
        days.push({
          date,
          day,
          isCurrentMonth: false,
          isToday: false,
          hasArticle: articleSet.has(date)
        })
      }

      this.setData({ days })
    },

    formatDate(date: Date): string {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    },

    prevMonth() {
      let { year, month } = this.data
      if (month === 1) {
        year--
        month = 12
      } else {
        month--
      }
      this.setData({ year, month })
      this.generateDays()
    },

    nextMonth() {
      let { year, month } = this.data
      if (month === 12) {
        year++
        month = 1
      } else {
        month++
      }
      this.setData({ year, month })
      this.generateDays()
    },

    selectDate(e: WechatMiniprogram.TouchEvent) {
      const { date, isCurrentMonth } = e.currentTarget.dataset
      if (!isCurrentMonth) return

      this.triggerEvent('select', { date })
      this.onClose()
    }
  }
})
