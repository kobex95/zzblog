// EdgeOne函数数据库连接模块
const { PrismaClient } = require('@prisma/client')

let prisma = null

// 创建Prisma客户端
const createPrismaClient = () => {
  return new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    log: ['error', 'warn'],
  })
}

// 获取Prisma客户端（函数环境下的单例模式）
const getPrismaClient = () => {
  if (!prisma) {
    prisma = createPrismaClient()
  }
  return prisma
}

// 数据库操作包装器
const withDatabase = (handler) => {
  return async (event, context) => {
    let client = null
    try {
      client = getPrismaClient()

      // 测试连接
      await client.$connect()

      // 执行处理器
      const result = await handler(event, context, client)

      return result
    } catch (error) {
      console.error('Database error:', error)

      return {
        statusCode: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify({
          success: false,
          error: {
            code: 'DATABASE_ERROR',
            message: 'Database operation failed',
          },
        }),
      }
    } finally {
      if (client) {
        await client.$disconnect()
      }
    }
  }
}

// 通用查询方法
class DatabaseService {
  constructor(client) {
    this.client = client
  }

  // 用户相关
  async findUserByEmail(email) {
    return this.client.user.findUnique({
      where: { email },
      include: {
        articles: true,
      },
    })
  }

  async createUser(userData) {
    return this.client.user.create({
      data: userData,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })
  }

  // 文章相关
  async findArticles(params = {}) {
    const {
      page = 1,
      limit = 10,
      categoryId,
      tagId,
      status = 'PUBLISHED',
      search,
    } = params

    const skip = (page - 1) * limit
    const where = { status }

    if (categoryId) {
      where.categoryId = categoryId
    }

    if (tagId) {
      where.tags = {
        some: {
          tagId,
        },
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
        { excerpt: { contains: search } },
      ]
    }

    const [articles, total] = await Promise.all([
      this.client.article.findMany({
        where,
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
          category: true,
          tags: {
            include: {
              tag: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.client.article.count({ where }),
    ])

    return {
      articles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    }
  }

  async findArticleById(id) {
    return this.client.article.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })
  }

  async createArticle(articleData) {
    const { tagIds, ...data } = articleData

    return this.client.article.create({
      data: {
        ...data,
        tags: tagIds ? {
          create: tagIds.map(tagId => ({
            tag: { connect: { id: tagId } },
          })),
        } : undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })
  }

  async updateArticle(id, articleData) {
    const { tagIds, ...data } = articleData

    // 如果有标签更新，先删除现有关联
    if (tagIds !== undefined) {
      await this.client.articleTag.deleteMany({
        where: { articleId: id },
      })
    }

    return this.client.article.update({
      where: { id },
      data: {
        ...data,
        tags: tagIds ? {
          create: tagIds.map(tagId => ({
            tag: { connect: { id: tagId } },
          })),
        } : undefined,
        updatedAt: new Date(),
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })
  }

  async deleteArticle(id) {
    return this.client.article.delete({
      where: { id },
    })
  }

  // 分类相关
  async findCategories() {
    return this.client.category.findMany({
      include: {
        _count: {
          select: {
            articles: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    })
  }

  async createCategory(categoryData) {
    return this.client.category.create({
      data: categoryData,
    })
  }

  // 标签相关
  async findTags() {
    return this.client.tag.findMany({
      include: {
        _count: {
          select: {
            articles: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    })
  }

  async createTag(tagData) {
    return this.client.tag.create({
      data: tagData,
    })
  }

  // 系统配置
  async getSystemConfig(key) {
    const config = await this.client.systemConfig.findUnique({
      where: { key },
    })
    return config ? config.value : null
  }

  async setSystemConfig(key, value, type = 'STRING') {
    return this.client.systemConfig.upsert({
      where: { key },
      update: { value, type },
      create: { key, value, type },
    })
  }
}

module.exports = {
  withDatabase,
  DatabaseService,
  getPrismaClient,
}