# Reacord - 英语学习小程序

基于微信小程序的英语学习应用，包含文章阅读、单词学习、电子书阅读、AI 助记等功能。

## 功能特性

- **文库 (Void)** - 文章阅读与管理，支持在线导入文章
- **书架 (Resound)** - 电子书阅读，支持 TXT、EPUB 格式
- **推荐 (Wish)** - 每日文章推荐，日历视图查看历史推荐
- **单词本 (Mark)** - 单词学习与复习，配对游戏
- **设置 (Orbit)** - 邀请码激活阅读导师权益

### AI 助记卡

阅读导师专享功能，为单词生成个性化助记内容，帮助快速记忆。

## 技术栈

| 层级  | 技术                 |
| --- | ------------------ |
| 前端  | 微信小程序 (TypeScript) |
| 后端  | Express + Prisma   |
| 数据库 | MySQL 8.0          |
| 缓存  | Redis 7            |
| AI  | 火山引擎               |

## 项目结构

```
miniprogram/          小程序前端
├── components/       组件
│   ├── AiMemoryCard/ AI助记卡
│   ├── Calendar/     日历选择器
│   ├── WordPopup/    单词弹窗
│   └── ...
├── pages/            页面
├── services/         API 服务
├── utils/            工具函数
└── types/            类型定义

server/               后端服务
├── src/
│   ├── controllers/  控制器
│   ├── routes/       路由
│   ├── services/     服务层
│   └── utils/        工具
├── prisma/           数据库模型
└── docker-compose.*.yml

docs/                 项目文档
```

## 快速开始

### 环境要求

- Node.js 20+
- Docker & Docker Compose
- 微信开发者工具

### 启动后端

```bash
cd server
docker-compose -f docker-compose.dev.yml up -d
```

服务端口：

- API: `http://localhost:3001`
- MySQL: `3306`
- Redis: `6379`

### 配置小程序

修改 `miniprogram/utils/config.ts`：

```typescript
export const env = {
  baseUrl: 'http://localhost:3001/api',
  // ...
}
```

### 数据库管理

```bash
cd server
npm run db:studio
```

访问 `http://localhost:5555` 可视化管理数据库。

## 环境变量

在 `server/` 目录创建 `.env` 文件：

```env
# 服务器
PORT=3001
NODE_ENV=development

# 安全密钥
JWT_SECRET=your-jwt-secret

# 微信小程序
WX_APPID=your-appid
WX_SECRET=your-secret

# 数据库
DATABASE_URL=mysql://user:password@localhost:3306/reacord

# Redis
REDIS_URL=redis://localhost:6379

# AI 服务
BAILIAN_API_KEY=your-api-key
```

## 生产部署

```bash
cd server
docker-compose up -d
```

## 运行截图

![截图1](./screenshot/1646011648dd1040a8a9230ee0dd221c.jpg)

![截图2](./screenshot/20d3ca6ce2c1844a4930567711b4cad6.jpg)

![截图3](./screenshot/491ed46597e9674c1b05c7c1656aa1aa.jpg)

![截图4](./screenshot/7876f33027ee2fb34b04fb2cf64e8dd0.jpg)

![截图5](./screenshot/8cfeccec5e071f8d2551eabe52e0ecfe.jpg)

![截图6](./screenshot/9f18cd4cc51f463dfcfc665008076b22.jpg)

![截图7](./screenshot/c8188e24967d6cccb32471a88bb42f85.jpg)

## 许可证

本项目采用 **MIT License with Non-Commercial Restriction** 许可证。

- ✅ 允许个人学习、研究、非商业使用
- ✅ 允许修改和分发
- ❌ 禁止商业用途
- ❌ 禁止销售本软件或其衍生作品

详见 [LICENSE](./LICENSE) 文件。
