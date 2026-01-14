// EdgeOne函数配置
module.exports = {
  // 环境变量
  env: {
    NODE_ENV: process.env.NODE_ENV || 'production',
    DATABASE_URL: process.env.DATABASE_URL,
    TURSO_AUTH_TOKEN: process.env.TURSO_AUTH_TOKEN,
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    CORS_ORIGINS: process.env.CORS_ORIGINS || '*',
    TWIKOO_ENV_ID: process.env.TWIKOO_ENV_ID,
    TWIKOO_REGION: process.env.TWIKOO_REGION || 'ap-shanghai',
    REDIS_URL: process.env.REDIS_URL,
  },

  // 函数配置
  functions: {
    timeout: 30000, // 30秒
    memory: 512, // 512MB
    concurrency: 10,
    runtime: 'nodejs18',
  },

  // 区域配置
  region: process.env.EDGEONE_REGION || 'ap-shanghai',

  // 缓存配置
  cache: {
    ttl: 3600, // 1小时
    maxAge: 86400, // 24小时
  },

  // 安全配置
  security: {
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15分钟
      max: 100, // 最大请求数
    },
    cors: {
      origins: process.env.CORS_ORIGINS?.split(',') || ['*'],
      credentials: true,
    },
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https:"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'", "https://twikoo.vercel.app"],
        },
      },
    },
  },
}