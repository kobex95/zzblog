// 标签管理函数
const { ApiResponse } = require('../utils')
const { withDatabase, DatabaseService } = require('../utils/database')
const { authenticate, authorize } = require('../auth')

// 获取标签列表
exports.list = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)
    const tags = await db.findTags()

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(tags)),
    }
  } catch (error) {
    console.error('List tags error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取标签列表失败')),
    }
  }
})

// 获取标签详情
exports.get = withDatabase(async (event, context, prisma) => {
  try {
    const { id } = event.pathParameters

    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            articles: true,
          },
        },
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
            category: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          take: 10, // 只返回最近10篇文章
        },
      },
    })

    if (!tag) {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.notFound('标签不存在')),
      }
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(tag)),
    }
  } catch (error) {
    console.error('Get tag error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取标签详情失败')),
    }
  }
})

// 创建标签
exports.create = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const tagData = JSON.parse(event.body)

          // 生成slug
          if (!tagData.slug) {
            tagData.slug = tagData.name
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          }

          // 设置默认颜色
          if (!tagData.color) {
            const colors = [
              '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
              '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'
            ]
            tagData.color = colors[Math.floor(Math.random() * colors.length)]
          }

          const tag = await db.createTag(tagData)

          return {
            statusCode: 201,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(tag, '标签创建成功')),
          }
        } catch (error) {
          console.error('Create tag error:', error)

          // 处理重复的slug错误
          if (error.code === 'P2002' && error.meta?.target?.includes('slug')) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('标签标识符已存在', 'DUPLICATE_SLUG')),
            }
          }

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('标签创建失败')),
          }
        }
      }
    )
  )
)

// 更新标签
exports.update = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters
          const tagData = JSON.parse(event.body)

          // 检查标签是否存在
          const existingTag = await prisma.tag.findUnique({
            where: { id },
          })

          if (!existingTag) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('标签不存在')),
            }
          }

          // 如果名称改变，重新生成slug
          if (tagData.name && tagData.name !== existingTag.name) {
            tagData.slug = tagData.name
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          }

          const tag = await prisma.tag.update({
            where: { id },
            data: tagData,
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
            body: JSON.stringify(ApiResponse.success(tag, '标签更新成功')),
          }
        } catch (error) {
          console.error('Update tag error:', error)

          // 处理重复的slug错误
          if (error.code === 'P2002' && error.meta?.target?.includes('slug')) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('标签标识符已存在', 'DUPLICATE_SLUG')),
            }
          }

          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('标签更新失败')),
          }
        }
      }
    )
  )
)

// 删除标签
exports.delete = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const { id } = event.pathParameters

          // 检查标签是否存在
          const existingTag = await prisma.tag.findUnique({
            where: { id },
            include: {
              _count: {
                select: {
                  articles: true,
                },
              },
            },
          })

          if (!existingTag) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('标签不存在')),
            }
          }

          // 检查是否有文章使用此标签
          if (existingTag._count.articles > 0) {
            return {
              statusCode: 400,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.error('该标签下还有文章，无法删除', 'TAG_IN_USE')),
            }
          }

          await prisma.tag.delete({
            where: { id },
          })

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(null, '标签删除成功')),
          }
        } catch (error) {
          console.error('Delete tag error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('标签删除失败')),
          }
        }
      }
    )
  )
)