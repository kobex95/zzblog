#!/bin/bash

# EdgeOne博客系统函数部署脚本
# 使用方法: ./deploy.sh [staging|production]

set -e

# 配置变量
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
FUNCTIONS_DIR="$PROJECT_ROOT/functions"

# 部署环境
ENVIRONMENT=${1:-staging}
echo "🚀 开始部署 EdgeOne 博客系统函数到 $ENVIRONMENT 环境..."

# 检查必需的命令
check_command() {
    if ! command -v $1 &> /dev/null; then
        echo "❌ 错误: $1 命令未找到，请先安装"
        exit 1
    fi
}

echo "🔍 检查必需的命令..."
check_command "node"
check_command "npm"
check_command "edgeone"

# 检查环境变量
check_env_vars() {
    local required_vars=("$@")
    for var in "${required_vars[@]}"; do
        if [[ -z "${!var}" ]]; then
            echo "❌ 错误: 环境变量 $var 未设置"
            echo "请在 .env 文件中设置该变量"
            exit 1
        fi
    done
}

echo "🔧 检查环境变量..."
if [[ "$ENVIRONMENT" == "production" ]]; then
    check_env_vars "DATABASE_URL" "TURSO_AUTH_TOKEN" "JWT_SECRET" "CORS_ORIGINS"
else
    check_env_vars "DATABASE_URL" "TURSO_AUTH_TOKEN" "JWT_SECRET"
fi

# 进入函数目录
cd "$FUNCTIONS_DIR"

# 安装依赖
echo "📦 安装函数依赖..."
npm ci --only=production

# 运行测试
echo "🧪 运行函数测试..."
npm test || {
    echo "❌ 测试失败，部署终止"
    exit 1
}

# 构建函数
echo "🔨 构建函数..."
npm run build

# 部署到 EdgeOne
echo "🚀 部署函数到 EdgeOne ($ENVIRONMENT)..."
if [[ "$ENVIRONMENT" == "production" ]]; then
    edgeone deploy --env production --config "$PROJECT_ROOT/edgeone-functions.yml"
else
    edgeone deploy --env staging --config "$PROJECT_ROOT/edgeone-functions.yml"
fi

# 验证部署
echo "✅ 验证部署..."
DEPLOYMENT_URL=$(edgeone url --env "$ENVIRONMENT" --health)

if [[ $? -eq 0 ]]; then
    echo "🎉 部署成功!"
    echo "🌐 应用地址: $DEPLOYMENT_URL"
    echo "❤️  健康检查: $DEPLOYMENT_URL/health"

    # 测试健康检查
    echo "🔍 测试健康检查..."
    if curl -f "$DEPLOYMENT_URL/health" &> /dev/null; then
        echo "✅ 健康检查通过"
    else
        echo "⚠️  健康检查失败，但部署可能仍在进行中"
        echo "请等待几分钟后重试健康检查"
    fi
else
    echo "❌ 部署失败"
    edgeone logs --env "$ENVIRONMENT" --tail 50
    exit 1
fi

# 清理
echo "🧹 清理临时文件..."
npm run clean

echo "🎯 部署完成!"
echo ""
echo "📋 部署信息:"
echo "  - 环境: $ENVIRONMENT"
echo "  - URL: $DEPLOYMENT_URL"
echo "  - 时间: $(date)"
echo ""
echo "📊 监控命令:"
echo "  - 查看日志: edgeone logs --env $ENVIRONMENT"
echo "  - 查看指标: edgeone metrics --env $ENVIRONMENT"
echo "  - 查看状态: edgeone status --env $ENVIRONMENT"