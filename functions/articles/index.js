// 文章管理函数
const { ApiResponse } = require('../utils')
const { withDatabase, DatabaseService } = require('../utils/database')
const { authenticate, authorize } = require('../auth')

// 获取文章列表
exports.list = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)

    // 解析查询参数
    const params = event.queryStringParameters || {}
    const {
      page = 1,
      limit = 10,
      categoryId,
      tagId,
      status,
      search,
    } = params

    const result = await db.findArticles({
      page: parseInt(page),
      limit: parseInt(limit),
      categoryId,
      tagId,
      status,
      search,
    })

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(result)),
    }
  } catch (error) {
    console.error('List articles error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取文章列表失败')),
    }
  }
})

// 获取文章详情
exports.get = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)
    const { id } = event.pathParameters

    const article = await db.findArticleById(id)
    if (!article) {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.notFound('文章不存在')),
      }
    }

    // 如果是已发布的文章，增加浏览量
    if (article.status === 'PUBLISHED') {
      await prisma.article.update({
        where: { id },
        data: {
          viewCount: {
            increment: 1,
          },
        },
      })
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(article)),
    }
  } catch (error) {
    console.error('Get article error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取文章详情失败')),
    }
  }
})

// 创建文章
exports.create = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const articleData = JSON.parse(event.body)

          // 添加作者信息
          articleData.authorId = event.user.id
          articleData.slug = articleData.title
            .toLowerCase()
            .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')

          // 如果状态为已发布，设置发布时间
          if (articleData.status === 'PUBLISHED') {
            articleData.publishedAt = new Date()
          }

          const article = await db.createArticle(articleData)

          return {
            statusCode: 201,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(article, '文章创建成功')),
          }
        } catch (error) {
          console.error('Create article error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('文章创建失败')),
          }
        }
      }
    )
  )
)

// 更新文章
exports.update = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters
          const articleData = JSON.parse(event.body)

          // 检查文章是否存在
          const existingArticle = await db.findArticleById(id)
          if (!existingArticle) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('文章不存在')),
            }
          }

          // 更新slug（如果标题改变了）
          if (articleData.title && articleData.title !== existingArticle.title) {
            articleData.slug = articleData.title
              .toLowerCase()
              .replace(/[^a-z0-9\u4e00-\u9fa5]/g, '-')
              .replace(/-+/g, '-')
              .replace(/^-|-$/g, '')
          }

          // 如果状态从草稿变为已发布，设置发布时间
          if (
            existingArticle.status === 'DRAFT' &&
            articleData.status === 'PUBLISHED'
          ) {
            articleData.publishedAt = new Date()
          }

          const article = await db.updateArticle(id, articleData)

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(article, '文章更新成功')),
          }
        } catch (error) {
          console.error('Update article error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('文章更新失败')),
          }
        }
      }
    )
  )
)

// 删除文章
exports.delete = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters

          // 检查文章是否存在
          const existingArticle = await db.findArticleById(id)
          if (!existingArticle) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('文章不存在')),
            }
          }

          await db.deleteArticle(id)

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(null, '文章删除成功')),
          }
        } catch (error) {
          console.error('Delete article error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('文章删除失败')),
          }
        }
      }
    )
  )
)

// 发布文章
exports.publish = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters

          const article = await db.updateArticle(id, {
            status: 'PUBLISHED',
            publishedAt: new Date(),
          })

          if (!article) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('文章不存在')),
            }
          }

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(article, '文章发布成功')),
          }
        } catch (error) {
          console.error('Publish article error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('文章发布失败')),
          }
        }
      }
    )
  )
)

// 取消发布文章
exports.unpublish = withDatabase(
  authenticate(
    authorize(['ADMIN'])(
      async (event, context, prisma) => {
        try {
          const db = new DatabaseService(prisma)
          const { id } = event.pathParameters

          const article = await db.updateArticle(id, {
            status: 'DRAFT',
          })

          if (!article) {
            return {
              statusCode: 404,
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Credentials': 'true',
              },
              body: JSON.stringify(ApiResponse.notFound('文章不存在')),
            }
          }

          return {
            statusCode: 200,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.success(article, '文章已取消发布')),
          }
        } catch (error) {
          console.error('Unpublish article error:', error)
          return {
            statusCode: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Credentials': 'true',
            },
            body: JSON.stringify(ApiResponse.error('取消发布失败')),
          }
        }
      }
    )
  )
)