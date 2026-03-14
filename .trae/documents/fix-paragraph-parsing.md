# 文章段落显示问题分析与修复计划

## 问题分析

### 问题现象
读取的文章没有正确划分段落，所有内容挤在一起。

### 根本原因
**问题不在 ScrapingBee，而在前端解析代码！**

在 `miniprogram/components/ArticleContent/ArticleContent.ts` 第 114-122 行：

```javascript
const cleanText = text
  .replace(/<[^>]+>/g, ' ')       // 移除 HTML 标签
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ')           // ← 问题在这里！
  .trim()
```

**问题**：`.replace(/\s+/g, ' ')` 把所有空白字符（包括 `\n` 换行符）都替换成了单个空格！

然后在第 126 行：
```javascript
const textParagraphs = cleanText.split(/\n\n+/).map(para => {
```

由于换行符已经被替换成空格，`split(/\n\n+/)` 永远无法分割出多个段落！

### ScrapingBee 返回的内容
ScrapingBee 返回的是完整 HTML，包含 `<p>` 标签等段落标记。后端使用 `@mozilla/readability` 解析后，输出的 `article.content` 是带 HTML 标签的内容，例如：

```html
<p>This is paragraph one.</p>
<p>This is paragraph two.</p>
<p>This is paragraph three.</p>
```

但前端解析时：
1. `.replace(/<[^>]+>/g, ' ')` 把 `<p>` 和 `</p>` 都替换成了空格
2. `.replace(/\s+/g, ' ')` 把换行符也替换成了空格
3. 最终变成：`This is paragraph one. This is paragraph two. This is paragraph three.`

## 解决方案

### 方案：修改前端解析逻辑

在移除 HTML 标签之前，先将 `<p>`、`<br>` 等段落标签转换为换行符。

**修改文件**：`miniprogram/components/ArticleContent/ArticleContent.ts`

**修改内容**：

```javascript
const cleanText = text
  // 先将段落标签转换为双换行符
  .replace(/<\/p>/gi, '\n\n')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<\/div>/gi, '\n')
  .replace(/<\/h[1-6]>/gi, '\n\n')
  // 再移除其他 HTML 标签
  .replace(/<[^>]+>/g, ' ')
  // HTML 实体转换
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  // 只合并连续空格，保留换行符
  .replace(/[^\S\n]+/g, ' ')
  // 合并多余换行
  .replace(/\n{3,}/g, '\n\n')
  .trim()
```

## 实施步骤

1. **修改前端解析代码**
   - 文件：`miniprogram/components/ArticleContent/ArticleContent.ts`
   - 在 `parseTextContent` 方法中，修改文本清理逻辑

2. **测试验证**
   - 重新编译小程序
   - 打开一篇推荐文章
   - 检查段落是否正确显示

## 预期效果

修复后，文章将正确按段落显示，每个 `<p>` 标签对应一个段落。
