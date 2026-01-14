import dotenv from 'dotenv'

// 加载环境变量
dotenv.config()

interface Config {
  nodeEnv: string
  port: number
  databaseUrl: string
  jwtSecret: string
  jwtExpiresIn: string
  redisUrl?: string
  corsOrigins: string[]
  uploadPath: string
  maxFileSize: number
  twikooEnvId?: string
  twikooRegion?: string
}

export const config: Config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  redisUrl: process.env.REDIS_URL,
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:5173'],
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
  twikooEnvId: process.env.TWIKOO_ENV_ID,
  twikooRegion: process.env.TWIKOO_REGION || 'ap-shanghai',
}

// 验证必需的环境变量
const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET']

if (config.nodeEnv === 'production') {
  requiredEnvVars.push('CORS_ORIGINS')
}

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`缺少必需的环境变量: ${envVar}`)
  }
}

// EdgeOne环境特殊处理
if (process.env.EDGEONE_ENV) {
  config.corsOrigins = ['*'] // EdgeOne环境下允许所有来源
}