# EPUB 格式支持开发计划

## 项目背景

Reacord 已支持 TXT 格式电子书阅读，现在需要扩展支持 EPUB 格式。EPUB 是一种基于 ZIP 压缩的电子书格式，包含 HTML/XHTML 内容、CSS 样式、图片资源和元数据文件。

## 核心挑战

1. **EPUB 结构复杂**：包含 OPF、NCX、HTML 等多种文件格式
2. **图片资源处理**：需要提取和存储封面、插图等
3. **CSS 样式解析**：需要处理内联样式和外部样式表
4. **HTML 到纯文本转换**：需要提取可读文本内容

## 技术方案

### 1. 依赖选择

使用 `epub2` 库（Node.js EPUB 解析库）：
- 成熟稳定，支持 EPUB 2/3
- 自动解压和解析 OPF/NCX
- 提供章节遍历和元数据提取
- 支持图片资源访问

### 2. 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                    EpubParser (解析器)                       │
├─────────────────────────────────────────────────────────────┤
│  1. 解压 EPUB (ZIP)                                          │
│  2. 解析 OPF (元数据 + 清单 +  spine)                         │
│  3. 解析 NCX/导航 (目录结构)                                  │
│  4. 提取章节 HTML                                            │
│  5. HTML → 纯文本转换                                        │
│  6. 提取图片资源                                             │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   统一输出格式 (ParsedBook)                   │
│              (复用现有 TXT 解析器的输出结构)                   │
└─────────────────────────────────────────────────────────────┘
```

## 开发任务清单

### Phase 1: 基础 EPUB 解析器

#### 1.1 安装依赖
- [ ] 安装 `epub2` 库
- [ ] 安装 `@types/epub2` (如有需要)

#### 1.2 创建 EpubParser 类
**文件**: `server/src/services/parsers/EpubParser.ts`

**功能职责**:
- 检测 EPUB 格式 (ZIP 文件头 + mimetype)
- 解析 OPF 文件获取元数据
- 解析 spine 获取章节顺序
- 解析 NCX 获取目录结构
- 提取章节 HTML 内容
- 转换 HTML 为纯文本
- 提取封面图片

**核心方法**:
```typescript
class EpubParser extends BookParser {
  readonly format = 'epub'
  readonly supportedExtensions = ['epub']

  detectFormat(fileBuffer: Buffer): boolean
  parse(fileBuffer: Buffer, options?: ParseOptions): Promise<ParsedBook>
  extractMetadata(fileBuffer: Buffer): Promise<BookMetadata>
  
  // 私有方法
  private extractTextFromHtml(html: string): string
  private parseHtmlToParagraphs(html: string): ParsedParagraph[]
  private extractCoverImage(epub: any): Promise<string | undefined>
}
```

#### 1.3 HTML 到文本转换
**文件**: `server/src/services/parsers/HtmlToText.ts`

**功能**:
- 使用 `jsdom` 解析 HTML
- 提取段落文本
- 保留基本格式 (标题、列表)
- 处理实体编码 (&amp; → &)

```typescript
export class HtmlToTextConverter {
  convert(html: string): {
    paragraphs: Array<{
      type: 'text' | 'heading' | 'list'
      content: string
    }>
  }
}
```

#### 1.4 注册解析器
**文件**: `server/src/services/BookService.ts`

修改：
```typescript
import { EpubParser } from './parsers/EpubParser.js'

ParserFactory.register(new TxtParser())
ParserFactory.register(new EpubParser()) // 新增
```

#### 1.5 更新文件上传限制
**文件**: `server/src/routes/book.ts`

修改 multer 配置支持 .epub 文件：
```typescript
fileFilter: (req, file, cb) => {
  const allowedTypes = ['text/plain', 'application/epub+zip']
  if (allowedTypes.includes(file.mimetype) || 
      file.originalname.endsWith('.txt') ||
      file.originalname.endsWith('.epub')) {
    cb(null, true)
  } else {
    cb(new Error('Only .txt and .epub files are allowed'))
  }
}
```

### Phase 2: 图片资源处理

#### 2.1 封面图片存储
**方案**: 
- 提取 EPUB 封面
- 转换为 base64 或上传到云存储
- 存储图片 URL 到数据库

#### 2.2 章节内图片处理
**方案**:
- 暂时忽略 (只提取文本)
- 或提取图片作为独立资源

### Phase 3: 前端支持

#### 3.1 更新文件选择
**文件**: `miniprogram/pages/bookshelf/index.ts`

修改导入功能支持 EPUB：
```typescript
extension: ['txt', 'epub']
```

#### 3.2 更新书籍列表显示
- 根据 format 显示不同图标
- 显示封面图片 (如果有)

### Phase 4: 测试与优化

#### 4.1 测试用例
- [ ] 纯文本 EPUB
- [ ] 带图片 EPUB
- [ ] 中文 EPUB
- [ ] 英文 EPUB
- [ ] 混合语言 EPUB
- [ ] 大文件 EPUB (>10MB)

#### 4.2 性能优化
- [ ] 大 EPUB 分块解析
- [ ] 图片懒加载
- [ ] 缓存解析结果

## 数据结构

### EPUB 解析输出
复用现有的 `ParsedBook` 结构：

```typescript
interface ParsedBook {
  title: string
  author?: string
  description?: string
  cover?: string  // 封面图片 URL
  language?: string
  format: 'epub'
  chapters: ParsedChapter[]
  totalWords: number
  totalChars: number
  metadata: BookMetadata
}
```

## 接口变更

无接口变更，复用现有 `/books/import` 接口。

## 风险评估

| 风险 | 影响 | 应对措施 |
|------|------|----------|
| epub2 库不兼容某些 EPUB | 解析失败 | 添加错误处理，提示用户 |
| 大 EPUB 内存占用高 | 服务器崩溃 | 流式解析，限制文件大小 |
| 复杂 CSS 样式丢失 | 排版混乱 | 保留基本结构，简化样式 |
| 图片提取失败 | 无封面 | 使用默认封面 |

## 后续扩展

1. **EPUB 3 支持**：多媒体内容
2. **目录导航**：支持 NCX 目录跳转
3. **样式保留**：支持自定义 CSS
4. **字体嵌入**：支持 EPUB 内嵌字体

## 时间估算

- Phase 1: 2-3 小时
- Phase 2: 1-2 小时
- Phase 3: 1 小时
- Phase 4: 2 小时

总计: 6-8 小时
