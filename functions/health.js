// 健康检查函数
const { ApiResponse } = require('../utils')
const { withDatabase } = require('../utils/database')

exports.handler = withDatabase(async (event, context, prisma) => {
  try {
    const startTime = Date.now()

    // 数据库连接测试
    const dbTestStart = Date.now()
    await prisma.$queryRaw`SELECT 1`
    const dbTestTime = Date.now() - dbTestStart

    // 系统信息
    const systemInfo = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'production',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    }

    // 数据库状态
    const databaseStatus = {
      connected: true,
      responseTime: `${dbTestTime}ms`,
      lastCheck: new Date().toISOString(),
    }

    // 检查关键环境变量
    const envCheck = {
      databaseUrl: !!process.env.DATABASE_URL,
      jwtSecret: !!process.env.JWT_SECRET,
      corsOrigins: !!process.env.CORS_ORIGINS,
    }

    const isHealthy = Object.values(envCheck).every(Boolean) && databaseStatus.connected

    const healthData = {
      ...systemInfo,
      database: databaseStatus,
      environment: envCheck,
      responseTime: `${Date.now() - startTime}ms`,
      functions: {
        auth: 'operational',
        articles: 'operational',
        categories: 'operational',
        tags: 'operational',
        search: 'operational',
      },
    }

    return {
      statusCode: isHealthy ? 200 : 503,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(healthData, isHealthy ? '系统健康' : '系统异常')),
    }
  } catch (error) {
    console.error('Health check error:', error)

    return {
      statusCode: 503,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('健康检查失败', 'HEALTH_CHECK_FAILED', {
        error: error.message,
        timestamp: new Date().toISOString(),
      })),
    }
  }
})