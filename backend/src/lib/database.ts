import { PrismaClient } from '@prisma/client'
import { config } from '@/config'
import { logger } from '@/utils/logger'

// 全局变量存储Prisma实例
let prisma: PrismaClient

// 创建Prisma客户端
export const createPrismaClient = (): PrismaClient => {
  const prismaClient = new PrismaClient({
    log: [
      {
        emit: 'event',
        level: 'query',
      },
      {
        emit: 'event',
        level: 'error',
      },
      {
        emit: 'event',
        level: 'info',
      },
      {
        emit: 'event',
        level: 'warn',
      },
    ],
  })

  // 监听日志事件
  prismaClient.$on('query', (e) => {
    if (config.nodeEnv === 'development') {
      logger.debug('数据库查询', {
        query: e.query,
        params: e.params,
        duration: e.duration,
        timestamp: e.timestamp,
      })
    }
  })

  prismaClient.$on('error', (e) => {
    logger.error('数据库错误', {
      target: e.target,
      message: e.message,
    })
  })

  prismaClient.$on('info', (e) => {
    logger.info('数据库信息', {
      target: e.target,
      message: e.message,
    })
  })

  prismaClient.$on('warn', (e) => {
    logger.warn('数据库警告', {
      target: e.target,
      message: e.message,
    })
  })

  return prismaClient
}

// 获取Prisma客户端实例
export const getPrismaClient = (): PrismaClient => {
  if (!prisma) {
    prisma = createPrismaClient()
  }
  return prisma
}

// 数据库连接测试
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    const client = getPrismaClient()
    await client.$connect()

    // 执行简单查询测试连接
    await client.$queryRaw`SELECT 1`

    logger.info('数据库连接成功')
    return true
  } catch (error) {
    logger.error('数据库连接失败', { error })
    return false
  }
}

// 数据库断开连接
export const disconnectDatabase = async (): Promise<void> => {
  if (prisma) {
    await prisma.$disconnect()
    logger.info('数据库连接已断开')
  }
}

// 优雅关闭
process.on('beforeExit', async () => {
  await disconnectDatabase()
})

process.on('SIGINT', async () => {
  await disconnectDatabase()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  await disconnectDatabase()
  process.exit(0)
})

// 默认导出
export default getPrismaClient()