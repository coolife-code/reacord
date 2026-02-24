#!/bin/bash

# ============================================
# Reacord 项目部署脚本
# 用于在新服务器上快速部署后端服务
# ============================================

set -e

echo "=========================================="
echo "Reacord 项目部署脚本"
echo "=========================================="

# 配置变量 - 使用你的域名
DOMAIN="thouart.top"
EMAIL="${EMAIL:-admin@thouart.top}"

# 检查是否为 root 用户
if [ "$EUID" -ne 0 ]; then 
    echo "请使用 root 用户运行此脚本"
    exit 1
fi

echo ""
echo "步骤 1/6: 安装必要软件..."
# 安装 Nginx 和 Certbot
if command -v yum &> /dev/null; then
    yum install -y epel-release
    yum install -y nginx certbot python3-certbot-nginx curl
elif command -v apt &> /dev/null; then
    apt update
    apt install -y nginx certbot python3-certbot-nginx curl
else
    echo "不支持的系统，请手动安装 nginx 和 certbot"
    exit 1
fi

echo ""
echo "步骤 2/6: 启动 Nginx..."
systemctl start nginx
systemctl enable nginx

echo ""
echo "步骤 3/6: 配置 Nginx..."
# 备份默认配置
cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak.$(date +%s) 2>/dev/null || true

# 删除默认 server 配置（如果存在）
if grep -q "server {" /etc/nginx/nginx.conf; then
    # 找到 server 配置的行号并删除
    sed -i '/server {/,/}/d' /etc/nginx/nginx.conf 2>/dev/null || true
fi

# 创建 Nginx 配置文件
cat > /etc/nginx/conf.d/reacord.conf << EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};
    
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# 测试配置
nginx -t

# 重载 Nginx
nginx -s reload

echo ""
echo "步骤 4/6: 检查后端服务..."
# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "正在安装 Docker..."
    curl -fsSL https://get.docker.com | sh
    systemctl start docker
    systemctl enable docker
fi

# 检查 Docker Compose 是否安装
if ! command -v docker-compose &> /dev/null; then
    echo "正在安装 Docker Compose..."
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
fi

echo ""
echo "步骤 5/6: 申请 SSL 证书..."
# 申请证书
certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --non-interactive --agree-tos --email ${EMAIL} || {
    echo "证书申请失败，请检查域名解析是否正确"
    echo "你可以稍后手动运行: certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
}

echo ""
echo "步骤 6/6: 验证部署..."
# 等待服务启动
sleep 3

# 测试 HTTP
echo -n "测试 HTTP: "
HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost/api 2>/dev/null || echo "failed")
echo "${HTTP_STATUS}"

# 测试 HTTPS（如果证书申请成功）
if [ -f "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" ]; then
    echo -n "测试 HTTPS: "
    HTTPS_STATUS=$(curl -s -o /dev/null -w "%{http_code}" --insecure https://localhost/api 2>/dev/null || echo "failed")
    echo "${HTTPS_STATUS}"
fi

echo ""
echo "=========================================="
echo "部署完成！"
echo "=========================================="
echo ""
echo "访问地址:"
echo "  HTTP:  http://${DOMAIN}"
echo "  HTTPS: https://${DOMAIN}"
echo ""
echo "请确保:"
echo "  1. 域名 ${DOMAIN} 已解析到本服务器 IP"
echo "  2. 安全组已开放 80 和 443 端口"
echo "  3. 后端服务已启动 (docker-compose up -d)"
echo ""
echo "查看服务状态:"
echo "  systemctl status nginx"
echo "  docker ps"
echo ""
