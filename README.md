# Reacord - 英语学习小程序

基于微信小程序的英语学习应用，包含文章阅读、单词学习、电子书阅读、AI 搜索推荐。

## 当前架构

- 前端：`miniprogram/`（微信开发者工具运行）
- 后端：`server/`（Docker 开发模式）
- 数据：MySQL + Redis（Docker 容器）
- 推荐：AI 搜索推荐（`/api/recommendations/search`），不再使用 RSS 定时推荐

## 开发模式（默认）

后端统一使用 Docker 开发模式。

```bash
cd server
docker-compose -f docker-compose.dev.yml up -d --remove-orphans
```

容器端口：
- API: `3001`
- MySQL: `3306`
- Redis: `6379`

小程序默认请求地址：
- `miniprogram/utils/config.ts` -> `http://localhost:3001/api`

### 关闭开发环境

推荐（日常开发）：

```bash
cd server
docker-compose -f docker-compose.dev.yml stop
```

说明：保留容器，仅停止服务，后续恢复更快。

仅关闭 API：

```bash
cd server
docker-compose -f docker-compose.dev.yml stop app-dev
```

按需清理（重置/排障时）：

```bash
cd server
docker-compose -f docker-compose.dev.yml down
```

## 生产模式

```bash
cd server
docker-compose up -d
```

## 目录

```text
miniprogram/   小程序前端
server/        后端服务与数据库编排
docs/          项目文档
```
