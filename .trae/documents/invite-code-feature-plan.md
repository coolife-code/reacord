# 邀请码功能实施计划

## 功能概述
实现双身份系统：阅读者（默认）和阅读导师。用户通过输入邀请码成为阅读导师，每个邀请码可被3人使用，阅读导师身份有效期180天。

## 需求确认

| 项目 | 说明 |
|------|------|
| 身份切换 | 输入正确邀请码后立即变成阅读导师 |
| 阅读导师特权 | 暂时没有特殊功能 |
| 邀请码生成 | 管理员在后端手动批量生成（一次10个） |
| 身份显示 | 在设置页面用户信息处显示 |
| 使用限制 | 每个邀请码总共可被3个人使用 |
| 有效期 | 阅读导师身份180天后自动失效变回阅读者 |

---

## 实施步骤

### 第一阶段：数据库设计

#### 1.1 修改 Prisma Schema
**文件**: `server/prisma/schema.prisma`

修改 `User` 模型，添加角色和过期时间字段：
```prisma
model User {
  id              Int       @id @default(autoincrement())
  openid          String    @unique @db.VarChar(64)
  nickname        String?   @db.VarChar(64)
  role            String    @default("reader") @db.VarChar(16)  // reader: 阅读者, tutor: 阅读导师
  tutorExpiredAt  DateTime? @map("tutor_expired_at")              // 阅读导师身份过期时间
  createdAt       DateTime  @default(now()) @map("created_at")
  
  // ... 其他关联字段
}
```

新增 `InviteCode` 模型：
```prisma
model InviteCode {
  id           Int       @id @default(autoincrement())
  code         String    @unique @db.VarChar(32)     // 邀请码
  maxUses      Int       @default(3) @map("max_uses") // 最大使用次数
  usedCount    Int       @default(0) @map("used_count") // 已使用次数
  isActive     Boolean   @default(true) @map("is_active") // 是否有效
  createdAt    DateTime  @default(now()) @map("created_at")
  
  usedByUsers  InviteCodeUsage[]
  
  @@map("invite_codes")
}

// 邀请码使用记录
model InviteCodeUsage {
  id           Int       @id @default(autoincrement())
  codeId       Int       @map("code_id")
  userId       Int       @map("user_id")
  usedAt       DateTime  @default(now()) @map("used_at")
  
  inviteCode   InviteCode @relation(fields: [codeId], references: [id])
  user         User       @relation(fields: [userId], references: [id])
  
  @@unique([codeId, userId])  // 一个用户不能使用同一个邀请码多次
  @@map("invite_code_usages")
}
```

同时需要在 `User` 模型中添加关联：
```prisma
model User {
  // ... 其他字段
  inviteCodeUsages InviteCodeUsage[]
}
```

#### 1.2 执行数据库迁移
```bash
cd server
npx prisma migrate dev --name add_invite_code_system
npx prisma generate
```

---

### 第二阶段：后端 API 开发

#### 2.1 创建邀请码服务
**文件**: `server/src/services/inviteCode.ts`

功能：
- 批量生成邀请码（管理员使用）
- 验证邀请码有效性
- 使用邀请码升级用户身份
- 检查阅读导师身份是否过期

#### 2.2 创建邀请码控制器
**文件**: `server/src/controllers/inviteCode.ts`

API 端点：
- `POST /api/invite-codes/generate` - 批量生成邀请码（管理员）
- `POST /api/invite-codes/verify` - 验证并使用邀请码
- `GET /api/invite-codes` - 获取邀请码列表（管理员）

#### 2.3 创建邀请码路由
**文件**: `server/src/routes/inviteCode.ts`

#### 2.4 修改用户相关接口
**文件**: `server/src/controllers/auth.ts`, `server/src/controllers/user.ts`

修改登录和获取用户信息接口，返回用户的 `role` 和 `tutorExpiredAt` 字段。

#### 2.5 添加定时任务（可选）
可以在用户每次登录或获取信息时检查身份是否过期，自动将过期的阅读导师降级为阅读者。

---

### 第三阶段：前端开发

#### 3.1 更新 TypeScript 类型定义
**文件**: `miniprogram/types/index.ts`

在 `User` 类型中添加：
```typescript
export interface User {
  id: number
  nickname?: string
  role: 'reader' | 'tutor'
  tutorExpiredAt?: string  // ISO 日期字符串
}
```

#### 3.2 创建邀请码服务
**文件**: `miniprogram/services/inviteCode.ts`

封装邀请码相关 API 调用：
- `verifyInviteCode(code: string)` - 验证并使用邀请码

#### 3.3 修改设置页面
**文件**: 
- `miniprogram/pages/settings/index.ts`
- `miniprogram/pages/settings/index.wxml`
- `miniprogram/pages/settings/index.wxss`

修改内容：
1. 在用户信息区域显示当前身份（阅读者/阅读导师）
2. 添加邀请码输入入口
3. 实现邀请码输入弹窗/页面
4. 验证成功后刷新用户身份显示

#### 3.4 添加身份过期提示
当阅读导师身份即将过期（如剩余7天）时，在设置页面显示提示。

---

### 第四阶段：管理员脚本

#### 4.1 创建批量生成邀请码脚本
**文件**: `server/scripts/generateInviteCodes.ts`

使用方式：
```bash
npx ts-node scripts/generateInviteCodes.ts --count=10
```

---

### 第五阶段：测试

1. **数据库迁移测试** - 确保迁移成功，字段正确
2. **API 测试** - 测试邀请码生成、验证、使用流程
3. **前端测试** - 测试邀请码输入、身份显示、过期处理
4. **边界测试** - 测试邀请码使用次数限制、身份过期逻辑

---

## 文件变更清单

### 后端文件
| 文件路径 | 操作 |
|---------|------|
| `server/prisma/schema.prisma` | 修改 - 添加字段和模型 |
| `server/src/services/inviteCode.ts` | 新增 |
| `server/src/controllers/inviteCode.ts` | 新增 |
| `server/src/routes/inviteCode.ts` | 新增 |
| `server/src/routes/index.ts` | 修改 - 注册新路由 |
| `server/src/controllers/auth.ts` | 修改 - 返回角色信息 |
| `server/src/controllers/user.ts` | 修改 - 返回角色信息 |
| `server/scripts/generateInviteCodes.ts` | 新增 |

### 前端文件
| 文件路径 | 操作 |
|---------|------|
| `miniprogram/types/index.ts` | 修改 - 添加类型定义 |
| `miniprogram/services/inviteCode.ts` | 新增 |
| `miniprogram/pages/settings/index.ts` | 修改 - 添加邀请码逻辑 |
| `miniprogram/pages/settings/index.wxml` | 修改 - 添加身份显示和输入入口 |
| `miniprogram/pages/settings/index.wxss` | 修改 - 添加样式 |

---

## 数据流图

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  管理员生成  │────▶│  InviteCode │────▶│  数据库存储  │
│  邀请码      │     │   表        │     │             │
└─────────────┘     └─────────────┘     └─────────────┘
                                               │
                                               ▼
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  用户成为   │◀────│  User表更新  │◀────│  用户使用   │
│  阅读导师   │     │  role字段   │     │  邀请码     │
└─────────────┘     └─────────────┘     └─────────────┘
                                               │
                                               ▼
                                        ┌─────────────┐
                                        │ 检查是否    │
                                        │ 超过180天   │
                                        └─────────────┘
```

---

## 注意事项

1. **安全性**：邀请码验证接口需要登录后才能访问
2. **幂等性**：同一个用户不能重复使用同一个邀请码
3. **并发处理**：邀请码使用次数更新需要考虑并发情况
4. **过期检查**：每次获取用户信息时检查阅读导师身份是否过期
