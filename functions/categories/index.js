// 分类管理函数
const { ApiResponse } = require('../utils')
const { withDatabase, DatabaseService } = require('../utils/database')
const { authenticate, authorize } = require('../auth')

// 获取分类列表
exports.list = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)
    const categories = await db.findCategories()

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(categories)),
    }
  } catch (error) {
    console.error('List categories error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取分类列表失败')),
    }
  }
})

// 获取分类详情
exports.get = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)
    const { id } = event.pathParameters

    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            articles: true,
          },
        },
        parent: true,
        children: true,
        articles: {
          where: {
            status: 'PUBLISHED',
          },
          include: {
            author: {
              select: {
                id: true,
                username: true,
              },
            },
            tags: {
              include: {
                tag: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 10, // 只返回最近10篇文章
        },
      },
    })

    if (!category) {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.notFound('分类不存在')),
      }
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(category)),
    }
  } catch (error) {
    console.error('Get category error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取分类详情失败')),
    }
  }
})

// 创建分类
exports.create = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const categoryData = JSON.parse(event.body)

          // 生成slug
          if (!categoryData.slug) {
            categoryData.slug = categoryData.name
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          }

          const category = await db.createCategory(categoryData)

          return {
            statusCode: 201,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(category, '分类创建成功')),
          }
        } catch (error) {
          console.error('Create category error:', error)

          // 处理重复的slug错误
          if (error.code === 'P2002' && error.meta?.target?.includes('slug')) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('分类标识符已存在', 'DUPLICATE_SLUG')),
            }
          }

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('分类创建失败')),
          }
        }
      }
    )
  )
)

// 更新分类
exports.update = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters
          const categoryData = JSON.parse(event.body)

          // 检查分类是否存在
          const existingCategory = await prisma.category.findUnique({
            where: { id },
          })

          if (!existingCategory) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('分类不存在')),
            }
          }

          // 如果名称改变，重新生成slug
          if (categoryData.name && categoryData.name !== existingCategory.name) {
            categoryData.slug = categoryData.name
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          }

          const category = await prisma.category.update({
            where: { id },
            data: categoryData,
            include: {
              _count: {
                select: {
                  articles: true,
                },
              },
            },
          })

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(category, '分类更新成功')),
          }
        } catch (error) {
          console.error('Update category error:', error)

          // 处理重复的slug错误
          if (error.code === 'P2002' && error.meta?.target?.includes('slug')) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('分类标识符已存在', 'DUPLICATE_SLUG')),
            }
          }

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('分类更新失败')),
          }
        }
      }
    )
  )
)

// 删除分类
exports.delete = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const { id } = event.pathParameters

          // 检查分类是否存在
          const existingCategory = await prisma.category.findUnique({
            where: { id },
            include: {
              _count: {
                select: {
                  articles: true,
                },
              },
            },
          })

          if (!existingCategory) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('分类不存在')),
            }
          }

          // 检查是否有文章使用此分类
          if (existingCategory._count.articles > 0) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('该分类下还有文章，无法删除', 'CATEGORY_IN_USE')),
            }
          }

          await prisma.category.delete({
            where: { id },
          })

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(null, '分类删除成功')),
          }
        } catch (error) {
          console.error('Delete category error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('分类删除失败')),
          }
        }
      }
    )
  )
)