# Reacord 小程序 New Yorker 风格重构规范

## Why
当前小程序的视觉设计较为基础，需要借鉴 The New Yorker 的经典杂志排版风格，提升整体的品质感和阅读体验。New Yorker 风格以优雅的排版、精致的细节和高对比度的黑白设计著称，非常适合英语阅读类应用。

## What Changes
- **全局视觉风格重构**：采用 New Yorker 经典黑白配色，优雅的衬线字体
- **推荐页重新设计**：改为杂志封面式文章列表，左文右图布局
- **文章阅读页优化**：更优雅的排版，更大的行高，更好的阅读体验
- **导航和头部优化**：简洁的顶部导航，去除多余装饰
- **组件样式统一**：所有卡片、按钮、弹窗统一新风格
- **新增空状态页面**：404/空数据状态的优雅展示

## Impact
- 受影响页面：library/index, library/article, recommend/index, bookshelf/index, vocabulary/index, settings/index
- 受影响组件：WordPopup, SentenceTranslate, ArticleContent, WordCard
- 全局样式：common.wxss, app.wxss, app.json

## ADDED Requirements

### Requirement: New Yorker 视觉风格系统
The system SHALL implement a New Yorker inspired visual design system.

#### Scenario: 配色方案
- **GIVEN** 用户打开任意页面
- **THEN** 页面使用以下配色：
  - 背景色：纯白色 `#FFFFFF`
  - 主文字：纯黑色 `#000000`
  - 次要文字：深灰色 `#333333`
  - 辅助文字：中灰色 `#666666`
  - 分割线：浅灰色 `#E5E5E5`
  - 强调色：New Yorker 红 `#E7131A`（仅用于特殊强调）
  - 高亮单词背景：`#FFF8DC` (浅黄色)

#### Scenario: 字体系统
- **GIVEN** 用户查看页面内容
- **THEN** 字体使用以下规范：
  - 英文标题：Georgia, 'Times New Roman', serif
  - 中文内容：'PingFang SC', 'Microsoft YaHei', sans-serif
  - 大标题：24px, font-weight: normal
  - 文章标题：20px, font-weight: normal
  - 正文：16px, line-height: 1.8
  - 辅助文字：12px

### Requirement: 推荐页杂志风格重构
The system SHALL redesign the recommend page with magazine-style layout.

#### Scenario: 页面头部
- **GIVEN** 用户进入推荐页
- **THEN** 页面顶部显示：
  - 大标题 "THE LATEST" (居中，Georgia字体，24px)
  - 副标题 "Every New Yorker post." (居中，14px，灰色)
  - 顶部与内容区间有分割线

#### Scenario: 文章列表布局
- **GIVEN** 推荐页展示文章列表
- **THEN** 每篇文章采用左文右图布局：
  - 左侧：标题(18px Georgia) + 摘要(14px，2行截断) + 作者(12px bold) + 日期(12px 灰色)
  - 右侧：方形图片 (120x120px)
  - 文章间有细分割线 (0.5px #E5E5E5)
  - 图片无圆角，保持杂志风格

#### Scenario: 文章卡片交互
- **GIVEN** 用户点击文章卡片
- **THEN** 整行可点击，跳转到文章详情
- **AND** 长按文章显示操作菜单（加入文库/取消）

### Requirement: 文章阅读页排版优化
The system SHALL optimize article reading page with elegant typography.

#### Scenario: 文章头部
- **GIVEN** 用户进入文章阅读页
- **THEN** 文章头部显示：
  - 返回按钮（左侧箭头）
  - 文章标题 (22px Georgia, 居中)
  - 来源信息 (12px, 灰色, 居中)

#### Scenario: 文章内容排版
- **GIVEN** 用户阅读文章内容
- **THEN** 内容区域：
  - 字体：Georgia, serif
  - 字号：18px
  - 行高：1.8
  - 段落间距：24px
  - 边距：左右 24px
  - 点击单词可查看释义
  - 长按句子可翻译

### Requirement: 文库页面优化
The system SHALL optimize library page with clean design.

#### Scenario: 搜索栏
- **GIVEN** 用户进入文库页
- **THEN** 搜索栏：
  - 简洁的输入框，底部边框样式
  - 占位符文字 "Search articles..."
  - 右侧导入按钮改为图标按钮 (+)

#### Scenario: 文章列表
- **GIVEN** 文库页展示文章列表
- **THEN** 文章项显示：
  - 标题 (16px Georgia)
  - 来源 + 日期 (12px 灰色)
  - 简洁的分割线
  - 左滑删除操作

### Requirement: 书架页面优化
The system SHALL optimize bookshelf page.

#### Scenario: 书籍展示
- **GIVEN** 用户进入书架页
- **THEN** 书籍以网格展示：
  - 2列网格布局
  - 书籍封面：3:4比例，无圆角
  - 书名 (14px, 单行截断)
  - 作者 (12px 灰色)

### Requirement: 单词本页面优化
The system SHALL optimize vocabulary page.

#### Scenario: 统计区域
- **GIVEN** 用户进入单词本页
- **THEN** 统计卡片：
  - 简洁的数字展示
  - 大数字 (32px Georgia)
  - 标签文字 (12px 灰色)
  - 无背景色，仅用分割线区分

#### Scenario: 操作按钮
- **GIVEN** 用户查看操作区域
- **THEN** 按钮：
  - 矩形按钮，细边框
  - 主按钮：黑底白字
  - 次按钮：白底黑框

### Requirement: 设置页面优化
The system SHALL optimize settings page.

#### Scenario: 设置项
- **GIVEN** 用户进入设置页
- **THEN** 设置项：
  - 简洁的列表布局
  - 左侧标签，右侧值/箭头
  - 细分割线
  - 无卡片背景

### Requirement: 空状态和错误页面
The system SHALL implement elegant empty and error states.

#### Scenario: 404页面
- **GIVEN** 页面不存在
- **THEN** 显示：
  - 大标题 "OOPS"
  - 说明文字 "Our apologies. This is, almost certainly, not the page you were looking for."
  - 插图区域（简约线条风格）
  - 返回按钮

#### Scenario: 空数据状态
- **GIVEN** 列表为空
- **THEN** 显示简洁文字提示，无复杂图标

## MODIFIED Requirements

### Requirement: TabBar样式
The system SHALL modify tabBar style to match new design.

#### Scenario: TabBar外观
- **GIVEN** 用户查看底部导航
- **THEN** TabBar：
  - 背景：白色
  - 文字：灰色 #666666
  - 选中：黑色 #000000
  - 无边框线，仅用细分割线
  - 字体：12px

### Requirement: 导航栏样式
The system SHALL modify navigation bar style.

#### Scenario: 导航栏外观
- **GIVEN** 用户查看顶部导航
- **THEN** 导航栏：
  - 背景：白色
  - 标题：黑色，Georgia字体
  - 返回按钮：黑色箭头

## REMOVED Requirements

### Requirement: 原配色方案
**Reason**: 替换为 New Yorker 黑白风格
**Migration**: 所有颜色引用更新为新配色

### Requirement: 原卡片阴影
**Reason**: New Yorker 风格采用扁平设计
**Migration**: 移除所有 box-shadow，改用细分割线
