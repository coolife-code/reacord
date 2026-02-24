#!/bin/bash

# Reacord 后端部署脚本

set -e

echo "🚀 开始部署 Reacord 后端服务..."

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker 未安装，请先安装 Docker${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose 未安装，请先安装 Docker Compose${NC}"
    exit 1
fi

# 检查环境变量文件
if [ ! -f .env ]; then
    echo -e "${YELLOW}⚠️  未找到 .env 文件，从 .env.production 复制...${NC}"
    cp .env.production .env
    echo -e "${YELLOW}⚠️  请编辑 .env 文件，修改密码和密钥后再运行此脚本${NC}"
    exit 1
fi

# 创建必要目录
echo "📁 创建必要目录..."
mkdir -p ssl
mkdir -p logs

# 检查 SSL 证书
if [ ! -f ssl/cert.pem ] || [ ! -f ssl/key.pem ]; then
    echo -e "${YELLOW}⚠️  未找到 SSL 证书，生成自签名证书...${NC}"
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout ssl/key.pem \
        -out ssl/cert.pem \
        -subj "/C=CN/ST=State/L=City/O=Organization/CN=localhost"
    echo -e "${YELLOW}⚠️  已生成自签名证书，生产环境请替换为真实证书${NC}"
fi

# 停止旧服务
echo "🛑 停止旧服务..."
docker-compose down --remove-orphans 2>/dev/null || true

# 拉取最新镜像
echo "📥 拉取最新镜像..."
docker-compose pull

# 构建应用镜像
echo "🔨 构建应用镜像..."
docker-compose build --no-cache

# 启动服务
echo "🚀 启动服务..."
docker-compose up -d

# 等待数据库就绪
echo "⏳ 等待数据库就绪..."
sleep 10

# 执行数据库迁移
echo "🗄️  执行数据库迁移..."
docker-compose exec -T app npx prisma migrate deploy

# 检查服务状态
echo "🔍 检查服务状态..."
docker-compose ps

# 健康检查
echo "🏥 健康检查..."
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -sf http://localhost:3000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ 服务部署成功！${NC}"
        echo ""
        echo "📋 服务信息："
        echo "  - API 地址: https://your-server-ip/api"
        echo "  - 健康检查: http://localhost:3000/health"
        echo ""
        echo "📊 查看日志: docker-compose logs -f"
        echo "🛑 停止服务: docker-compose down"
        echo ""
        exit 0
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo "  等待服务就绪... ($RETRY_COUNT/$MAX_RETRIES)"
    sleep 2
done

echo -e "${RED}❌ 服务启动超时，请检查日志: docker-compose logs${NC}"
exit 1
