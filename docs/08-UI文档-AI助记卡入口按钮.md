# UI文档：AI助记卡入口按钮（Word Card）

## 1. 设计目标

- 按钮文案统一为 `card`
- 按钮固定在单词卡片右上方
- 按钮尺寸小巧，不遮挡单词主体信息，不破坏卡片美观

## 2. 布局规范

## 2.1 位置
- 采用卡片内绝对定位：右上角内嵌
- 建议定位：`top: 8px; right: 8px`
- 紧凑卡片可降为 `top/right: 6px`，不低于 `4px`

## 2.2 尺寸
- 高度：`24px`
- 最小宽度：`44px`
- 内边距：`0 10px`
- 圆角：`12px`

## 2.3 文本
- 文案：`card`（统一小写）
- 字号：`12px`
- 行高：`16px`
- 字重：`500`

## 3. 视觉规范

| 状态 | 背景 | 文字 | 边框 |
|---|---|---|---|
| 默认 | `#F3F4F6` | `#374151` | `1px solid #E5E7EB` |
| Hover | `#EDEFF3` | `#1F2937` | `1px solid #E5E7EB` |
| Active | `#E5E7EB` | `#111827` | `1px solid #D1D5DB` |
| Disabled | `#F9FAFB` | `#9CA3AF` | `1px solid #F3F4F6` |

焦点态：
- `:focus-visible` 使用 `2px #3B82F6` 外描边
- `outline-offset: 2px`

## 4. 交互与动效

- Hover：仅颜色轻变化，不放大
- Active：轻压反馈 `transform: scale(0.97)`
- 过渡时长：
  - 颜色：`140ms`
  - 按压：`100ms`
- 动效曲线：`cubic-bezier(0.2, 0, 0, 1)`
- 降噪原则：不使用波纹、弹跳等强动效

## 5. 可访问性

- 视觉可小，点击热区需扩展到至少 `44x44`
- 支持键盘触发（Enter / Space）
- 语义标签建议：`aria-label="打开助记卡"`
- `prefers-reduced-motion: reduce` 时关闭缩放，仅保留颜色变化

## 6. 业务交互流程（按钮触发）

1. 用户点击右上角 `card`
2. 前端请求 `GET /api/word-memories/:word`
3. 命中缓存：直接打开助记卡弹层/详情
4. 未命中缓存：调用 `POST /api/word-memories/generate`
5. 返回结果后打开助记卡内容

## 7. 小程序落地建议

- 组件路径：`miniprogram/components/ai-memory-entry-button/`
  - `index.ts`
  - `index.wxml`
  - `index.wxss`
  - `index.json`
- 使用方式：在单词卡组件容器内挂载该入口按钮，并保持右上绝对定位

## 8. 验收标准

- 所有单词卡片入口按钮文案均为 `card`
- 按钮位于右上方且不遮挡单词、音标、释义主要内容
- 视觉风格统一，交互反馈克制
- 点击流程遵循“先查缓存，后生成”
