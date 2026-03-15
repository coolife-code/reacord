# 重构搜索逻辑计划

## 目标
将当前的火山引擎联网搜索重构为三步流程：
1. AI 根据用户输入生成搜索关键词
2. 调用 Tavily API 搜索相关网址和信息
3. AI 从搜索结果中筛选出合适的文章并格式化返回

## Tavily API 信息
- **API Key**: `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`
- **API Endpoint**: `https://api.tavily.com/search`
- **返回格式**:
```json
{
  "query": "搜索关键词",
  "answer": "AI 生成的答案摘要",
  "results": [
    {
      "title": "文章标题",
      "url": "文章链接",
      "content": "文章内容摘要",
      "score": 0.81,
      "favicon": "网站图标"
    }
  ]
}
```

## 实现步骤

### 步骤 1: 更新配置文件
**文件**: `server/src/utils/config.ts`
- 添加 `tavily.apiKey` 配置项

### 步骤 2: 重构 recommendation.ts
**文件**: `server/src/services/recommendation.ts`

#### 2.1 添加 Tavily 相关接口定义
```typescript
interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

interface TavilyResponse {
  query: string;
  answer: string;
  results: TavilyResult[];
}
```

#### 2.2 新增方法: `generateSearchKeywords(query: string): Promise<string[]>`
- 调用 AI（火山引擎）根据用户输入生成 2-3 个英文搜索关键词
- 返回关键词数组

#### 2.3 新增方法: `searchWithTavily(keywords: string[]): Promise<TavilyResult[]>`
- 调用 Tavily Search API
- 使用关键词进行搜索
- 返回搜索结果数组

#### 2.4 新增方法: `selectArticlesFromResults(results: TavilyResult[], originalQuery: string): Promise<SearchResultArticle[]>`
- 将 Tavily 搜索结果发送给 AI
- AI 筛选出 1-3 篇适合英语学习者的文章
- 返回格式化的文章数组（标题、网址、来源、简介）

#### 2.5 重构 `searchArticles(query: string)` 方法
整合上述三个步骤：
1. 调用 `generateSearchKeywords` 生成关键词
2. 调用 `searchWithTavily` 执行搜索
3. 调用 `selectArticlesFromResults` 筛选结果

### 步骤 3: 更新环境变量
**文件**: `server/.env`（需要用户手动添加）
```
TAVILY_API_KEY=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
```

## 数据流程图

```
用户输入 "我想看关于人工智能的文章"
        ↓
[步骤1] AI 生成关键词
        → ["artificial intelligence news", "AI technology latest", "machine learning articles"]
        ↓
[步骤2] Tavily API 搜索
        → 返回 10+ 条搜索结果（标题、URL、内容摘要、相关度分数）
        ↓
[步骤3] AI 筛选文章
        → 从搜索结果中挑选 1-3 篇适合英语学习者的文章
        → 添加中文简介
        ↓
返回格式化结果
[
  {
    "title": "The Future of AI: What to Expect in 2024",
    "url": "https://example.com/ai-future-2024",
    "source": "Tech News",
    "summary": "介绍2024年人工智能发展趋势和预期突破。"
  }
]
```

## 优势
1. **更精准的搜索**: AI 生成关键词比直接使用用户输入更专业
2. **真实可靠的来源**: Tavily 返回真实的搜索结果，不是 AI 编造
3. **智能筛选**: AI 可以根据英语学习者的需求筛选合适难度的文章
4. **解耦设计**: 搜索和筛选分离，便于维护和调试
