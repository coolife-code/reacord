// 壁虎动画组件
Component({
  data: {
    // 位置
    positionX: 0,
    positionY: 0,
    rotation: 0,
    // 动画状态
    isMoving: false,
    isBlinking: false,
    showHint: true,
    // 腿部动画状态
    legAnimation: {
      frontLeft: '',
      frontRight: '',
      backLeft: '',
      backRight: ''
    }
  },

  lifetimes: {
    attached() {
      // 组件加载时启动动画
      this.startIdleAnimation()
      this.startBlinkAnimation()
      this.startRandomMove()
    },

    detached() {
      // 清理定时器
      this.clearAllTimers()
    }
  },

  methods: {
    // 待机动画
    startIdleAnimation() {
      // 尾巴摆动由 CSS 处理
    },

    // 眨眼动画
    startBlinkAnimation() {
      const blink = () => {
        this.setData({ isBlinking: true })
        setTimeout(() => {
          this.setData({ isBlinking: false })
        }, 150)

        // 随机下一次眨眼时间 (2-6秒)
        const nextBlink = Math.random() * 4000 + 2000
        this.blinkTimer = setTimeout(blink, nextBlink)
      }

      this.blinkTimer = setTimeout(blink, 2000)
    },

    // 随机移动
    startRandomMove() {
      const move = () => {
        if (Math.random() > 0.6) {
          this.performMove()
        }

        // 3-8秒后再次尝试移动
        const nextMove = Math.random() * 5000 + 3000
        this.moveTimer = setTimeout(move, nextMove)
      }

      this.moveTimer = setTimeout(move, 3000)
    },

    // 执行移动
    performMove() {
      const directions = [
        { x: 30, y: 0, rotation: 0 },      // 右
        { x: -30, y: 0, rotation: 180 },   // 左
        { x: 0, y: -20, rotation: -90 },   // 上
        { x: 0, y: 20, rotation: 90 },     // 下
        { x: 20, y: -15, rotation: -45 },  // 右上
        { x: -20, y: -15, rotation: -135 },// 左上
        { x: 20, y: 15, rotation: 45 },    // 右下
        { x: -20, y: 15, rotation: 135 }   // 左下
      ]

      const direction = directions[Math.floor(Math.random() * directions.length)]

      // 计算新位置（限制在容器内）
      const newX = Math.max(-80, Math.min(80, this.data.positionX + direction.x))
      const newY = Math.max(-60, Math.min(60, this.data.positionY + direction.y))

      this.setData({
        isMoving: true,
        rotation: direction.rotation
      })

      // 腿部动画序列
      this.animateLegs()

      // 使用微信动画 API 移动
      const animation = wx.createAnimation({
        duration: 1000,
        timingFunction: 'ease-in-out'
      })

      animation.translateX(newX).translateY(newY).step()

      this.setData({
        positionX: newX,
        positionY: newY
      })

      // 移动结束后
      setTimeout(() => {
        this.setData({ isMoving: false })
      }, 1000)
    },

    // 腿部动画
    animateLegs() {
      const sequence = [
        { frontLeft: 'step', frontRight: '', backLeft: '', backRight: '' },
        { frontLeft: '', frontRight: 'step', backLeft: '', backRight: '' },
        { frontLeft: '', frontRight: '', backLeft: 'step', backRight: '' },
        { frontLeft: '', frontRight: '', backLeft: '', backRight: 'step' }
      ]

      sequence.forEach((step, index) => {
        setTimeout(() => {
          this.setData({ legAnimation: step })
        }, index * 200)
      })

      // 清除动画类
      setTimeout(() => {
        this.setData({
          legAnimation: {
            frontLeft: '',
            frontRight: '',
            backLeft: '',
            backRight: ''
          }
        })
      }, sequence.length * 200 + 200)
    },

    // 清理所有定时器
    clearAllTimers() {
      if (this.blinkTimer) {
        clearTimeout(this.blinkTimer)
      }
      if (this.moveTimer) {
        clearTimeout(this.moveTimer)
      }
    },

    // 手动触发移动（供外部调用）
    triggerMove() {
      this.performMove()
    },

    // 切换提示文字显示
    toggleHint(show: boolean) {
      this.setData({ showHint: show })
    }
  }
})
