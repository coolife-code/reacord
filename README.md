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

## 用 Prisma 查看数据库

### 开发环境

```bash
cd server
docker-compose -f docker-compose.dev.yml up -d
```

在浏览器中可视化查看数据库（Prisma Studio）：

```bash
cd server
npm run db:studio
```

启动后访问：`http://localhost:5555`

关闭方式：在启动 Prisma Studio 的终端按 `Ctrl + C`

### 生产环境

先确保生产容器已启动：

```bash
cd server
docker-compose up -d
```

在服务器上启动 Prisma Studio（建议换端口避免冲突）：

```bash
cd server
npx prisma studio --port 5556
```

若要直接通过服务器地址访问（不走 SSH）：

```bash
cd server
npx prisma studio --hostname 0.0.0.0 --port 5556
```

本机访问方式：

- 如果在服务器本机操作：`http://localhost:5556`
- 如果是远程服务器：先做 SSH 端口转发再访问本机 `http://localhost:5556`
- 如果已开放服务器 5556 端口：可直接访问 `http://<服务器IP>:5556`

关闭方式：在启动 Prisma Studio 的终端按 `Ctrl + C`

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

