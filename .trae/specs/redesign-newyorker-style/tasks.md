# Tasks

- [x] Task 1: 更新全局样式和配置
  - [x] SubTask 1.1: 更新 app.json 导航栏和TabBar配置（白色背景、黑色文字）
  - [x] SubTask 1.2: 重写 common.wxss 为 New Yorker 风格（配色、字体、按钮样式）
  - [x] SubTask 1.3: 更新 app.wxss 全局样式

- [x] Task 2: 重构推荐页 (recommend/index)
  - [x] SubTask 2.1: 重新设计页面头部（THE LATEST 标题 + 副标题）
  - [x] SubTask 2.2: 实现左文右图的文章列表布局
  - [x] SubTask 2.3: 更新样式为杂志风格（分割线、字体、间距）
  - [x] SubTask 2.4: 更新页面逻辑（添加作者字段显示）

- [x] Task 3: 优化文库页 (library/index)
  - [x] SubTask 3.1: 重新设计搜索栏（底部边框样式）
  - [x] SubTask 3.2: 优化文章列表项样式
  - [x] SubTask 3.3: 更新导入弹窗样式

- [x] Task 4: 优化文章阅读页 (library/article)
  - [x] SubTask 4.1: 更新文章头部样式（标题、来源居中）
  - [x] SubTask 4.2: 优化 ArticleContent 组件排版（字体、行高、间距）
  - [x] SubTask 4.3: 更新 WordPopup 组件样式
  - [x] SubTask 4.4: 更新 SentenceTranslate 组件样式

- [x] Task 5: 优化书架页 (bookshelf/index)
  - [x] SubTask 5.1: 更新头部样式
  - [x] SubTask 5.2: 优化书籍网格布局（无圆角封面）
  - [x] SubTask 5.3: 更新阅读页样式

- [x] Task 6: 优化单词本页 (vocabulary/index)
  - [x] SubTask 6.1: 重新设计统计区域（简洁数字展示）
  - [x] SubTask 6.2: 更新操作按钮样式（矩形边框按钮）
  - [x] SubTask 6.3: 优化 WordCard 组件样式
  - [x] SubTask 6.4: 更新单词列表页和复习页样式

- [x] Task 7: 优化设置页 (settings/index)
  - [x] SubTask 7.1: 重新设计用户信息区域
  - [x] SubTask 7.2: 更新设置列表样式（扁平化设计）

- [x] Task 8: 添加空状态页面
  - [x] SubTask 8.1: 创建 404/空状态页面组件
  - [x] SubTask 8.2: 更新各页面空状态显示

# Task Dependencies
- Task 2, 3, 4, 5, 6, 7 都依赖于 Task 1（全局样式更新）
- Task 4.2 依赖于 Task 4.1
- Task 4.3, 4.4 依赖于 Task 4.2
