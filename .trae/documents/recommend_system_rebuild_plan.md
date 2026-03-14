# 推荐系统重建计划

## 目标
重构推荐系统，使用火山引擎 API 实现用户自定义搜索推荐文章功能。

## 核心功能
1. 用户在推荐页输入框描述想要阅读的英文文章主题
2. 调用火山引擎 AI 联网搜索功能搜索相关文章
3. AI 返回结构化数据：标题、URL、中文概括
4. 搜索到的文章自动同步到所有用户当天的推荐页

---

## 实施步骤

### Phase 1: 后端改造

#### 1.1 创建新的推荐服务
**文件**: `server/src/services/recommendation.ts`

**功能**:
- 使用火山引擎 Responses API 进行联网搜索
- 配置 Web Search 工具
- 构建 Prompt 要求 AI 返回结构化 JSON

**Prompt 设计**:
```
请搜索与用户描述相关的英文文章，适合英语学习者阅读。

用户描述: {userQuery}

要求:
1. 使用联网搜索找到真实的、可访问的英文文章
2. 文章难度适中，适合中级英语学习者
3. 优先选择新闻、科普、文化类文章
4. 避免付费墙内容

返回格式 (JSON 数组):
[
  {
    "title": "文章英文标题",
    "url": "文章链接",
    "source": "来源网站",
    "summary": "中文概括，100字左右"
  }
]

请返回 5-10 篇文章。
```

**API 调用方式**:
- Endpoint: `https://ark.cn-beijing.volces.com/api/v3/responses`
- Model: `doubao-seed-1-6-250615` 或其他支持联网的模型
- Tools: `[{ "type": "web_search", "max_keyword": 3 }]`

#### 1.2 创建搜索接口
**文件**: `server/src/routes/recommendation.ts` (新建)

**接口**:
```typescript
POST /api/recommendations/search
Body: { query: string }
Response: { articles: SearchResultArticle[] }
```

**处理流程**:
1. 接收用户搜索关键词
2. 调用 recommendationService.searchArticles(query)
3. 对每篇文章爬取全文内容 (crawlerService)
4. 创建/更新 Article 记录，设置 recommendDate 为今天
5. 返回创建的文章列表

#### 1.3 修改文章控制器
**文件**: `server/src/controllers/article.ts`

**修改**:
- `getRecommendArticles`: 保持现状，按日期获取推荐文章

#### 1.4 注册路由
**文件**: `server/src/app.ts`

**修改**:
- 导入并注册 recommendationRoutes

---

### Phase 2: 前端改造

#### 2.1 修改推荐页 WXML
**文件**: `miniprogram/pages/recommend/index.wxml`

**新增**:
- 搜索输入框区域（放在日期栏上方）
- 搜索按钮
- 加载状态提示
- 搜索结果与原有推荐列表合并显示

**UI 结构**:
```xml
<view class="container">
  <!-- 搜索区域 -->
  <view class="search-section">
    <input class="search-input" 
           placeholder="描述你想阅读的英文文章主题..."
           bindinput="onSearchInput"
           value="{{searchQuery}}" />
    <button class="search-btn" bindtap="searchArticles">搜索</button>
  </view>
  
  <!-- 日期选择栏 -->
  <view class="date-bar">...</view>
  
  <!-- 加载状态 -->
  <view class="loading-state" wx:if="{{isSearching}}">
    <text>AI 正在搜索文章...</text>
  </view>
  
  <!-- 文章列表 -->
  <view class="article-list">...</view>
</view>
```

#### 2.2 修改推荐页 TS
**文件**: `miniprogram/pages/recommend/index.ts`

**新增数据**:
```typescript
interface RecommendData {
  // ... 原有数据
  searchQuery: string
  isSearching: boolean
}
```

**新增方法**:
- `onSearchInput(e)`: 处理输入
- `async searchArticles()`: 调用搜索接口
  - 调用 `articleApi.searchRecommendations(query)`
  - 成功后刷新推荐列表
  - 显示成功提示

#### 2.3 添加搜索样式
**文件**: `miniprogram/pages/recommend/index.wxss`

**新增样式**:
- `.search-section`: 搜索区域容器
- `.search-input`: 输入框样式
- `.search-btn`: 搜索按钮样式
- `.loading-state`: 加载状态样式

#### 2.4 创建 API 服务
**文件**: `miniprogram/services/article.ts`

**新增方法**:
```typescript
searchRecommendations(query: string): Promise<Article[]>
```

---

### Phase 3: 数据流设计

#### 3.1 搜索时序图
```
用户输入描述 -> 点击搜索
    |
    v
小程序调用 POST /api/recommendations/search
    |
    v
后端调用火山引擎 API (带 web_search 工具)
    |
    v
AI 联网搜索 -> 返回结构化文章列表
    |
    v
后端爬取每篇文章全文
    |
    v
创建 Article 记录 (recommendDate = 今天)
    |
    v
返回文章列表给小程序
    |
    v
小程序刷新推荐列表
    |
    v
所有用户今天都能看到这些文章
```

#### 3.2 数据库变更
无需变更，使用现有 Article 表的 `recommendDate` 字段

---

### Phase 4: 配置更新

#### 4.1 环境变量检查
**文件**: `server/.env`

**确认配置**:
```
BAILIAN_API_KEY=40f806c9-41fd-40c1-baed-e818a8874a51
```

#### 4.2 依赖检查
确保已安装:
- `@volcengine/ark` 或其他 HTTP 客户端（使用 fetch 即可）

---

## 文件修改清单

### 后端
| 文件 | 操作 | 说明 |
|------|------|------|
| `server/src/services/recommendation.ts` | 新建 | AI 搜索服务 |
| `server/src/routes/recommendation.ts` | 新建 | 搜索路由 |
| `server/src/app.ts` | 修改 | 注册路由 |

### 前端
| 文件 | 操作 | 说明 |
|------|------|------|
| `miniprogram/pages/recommend/index.wxml` | 修改 | 添加搜索框 |
| `miniprogram/pages/recommend/index.ts` | 修改 | 添加搜索逻辑 |
| `miniprogram/pages/recommend/index.wxss` | 修改 | 添加搜索样式 |
| `miniprogram/services/article.ts` | 修改 | 添加搜索 API |

---

## 测试计划

1. **单元测试**
   - 测试火山引擎 API 调用
   - 测试文章爬取和存储

2. **集成测试**
   - 完整搜索流程测试
   - 多用户查看同步测试

3. **边界测试**
   - 空搜索词处理
   - AI 返回格式异常处理
   - 网络超时处理

---

## 注意事项

1. **成本控制**: 联网搜索会消耗 API 额度，建议限制每天搜索次数
2. **内容安全**: 考虑添加敏感词过滤
3. **性能优化**: 搜索过程可能较慢（5-15秒），需要 loading 提示
4. **错误处理**: AI 可能返回不符合格式的内容，需要容错处理
