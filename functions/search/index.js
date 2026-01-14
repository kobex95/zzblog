// 搜索函数
const { ApiResponse } = require('../utils')
const { withDatabase, DatabaseService } = require('../utils/database')

// 搜索文章
exports.search = withDatabase(async (event, context, prisma) => {
  try {
    const db = new DatabaseService(prisma)
    const params = event.queryStringParameters || {}
    const {
      q = '',
      page = 1,
      limit = 10,
      categoryId,
      tagIds,
    } = params

    if (!q.trim()) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.error('搜索关键词不能为空', 'EMPTY_QUERY')),
      }
    }

    // 解析标签ID数组
    let tagIdArray = []
    if (tagIds) {
      tagIdArray = tagIds.split(',').filter(id => id.trim())
    }

    const result = await db.findArticles({
      page: parseInt(page),
      limit: parseInt(limit),
      search: q.trim(),
      categoryId,
      tagId: tagIdArray.length > 0 ? tagIdArray[0] : undefined, // 简化处理，只支持单个标签
      status: 'PUBLISHED',
    })

    // 计算相关性分数
    const articlesWithScore = result.articles.map(article => {
      let score = 0
      const query = q.toLowerCase()

      // 标题匹配权重最高
      if (article.title.toLowerCase().includes(query)) {
        score += 100
      }

      // 摘要匹配
      if (article.excerpt && article.excerpt.toLowerCase().includes(query)) {
        score += 50
      }

      // 内容匹配
      if (article.content.toLowerCase().includes(query)) {
        score += 25
      }

      return {
        ...article,
        relevanceScore: score,
        matchedFields: {
          title: article.title.toLowerCase().includes(query),
          excerpt: article.excerpt?.toLowerCase().includes(query),
          content: article.content.toLowerCase().includes(query),
        },
      }
    })

    // 按相关性分数排序
    articlesWithScore.sort((a, b) => b.relevanceScore - a.relevanceScore)

    const searchResult = {
      ...result,
      articles: articlesWithScore,
      query: q,
      searchTime: Date.now() - context.startTime,
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(searchResult)),
    }
  } catch (error) {
    console.error('Search error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('搜索失败')),
    }
  }
})

// 获取搜索建议
exports.suggestions = withDatabase(async (event, context, prisma) => {
  try {
    const params = event.queryStringParameters || {}
    const { q = '', limit = 10 } = params

    if (!q.trim()) {
      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.success([])),
      }
    }

    const query = q.trim().toLowerCase()
    const suggestions = []

    // 搜索标题建议
    const titleSuggestions = await prisma.article.findMany({
      where: {
        title: {
          contains: query,
          mode: 'insensitive',
        },
        status: 'PUBLISHED',
      },
      select: {
        title: true,
        slug: true,
      },
      take: parseInt(limit),
      orderBy: {
        viewCount: 'desc',
      },
    })

    suggestions.push(...titleSuggestions.map(article => ({
      type: 'article',
      text: article.title,
      url: `/article/${article.slug}`,
      category: '文章',
    })))

    // 搜索分类建议
    const categorySuggestions = await prisma.category.findMany({
      where: {
        OR: [
          {
            name: {
              contains: query,
              mode: 'insensitive',
            },
          },
          {
            slug: {
              contains: query,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        name: true,
        slug: true,
      },
      take: Math.max(1, parseInt(limit) - titleSuggestions.length),
    })

    suggestions.push(...categorySuggestions.map(category => ({
      type: 'category',
      text: category.name,
      url: `/category/${category.slug}`,
      category: '分类',
    })))

    // 搜索标签建议
    const tagSuggestions = await prisma.tag.findMany({
      where: {
        OR: [
          {
            name: {
              contains: query,
              mode: 'insensitive',
            },
          },
          {
            slug: {
              contains: query,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        name: true,
        slug: true,
        color: true,
      },
      take: Math.max(1, parseInt(limit) - titleSuggestions.length - categorySuggestions.length),
    })

    suggestions.push(...tagSuggestions.map(tag => ({
      type: 'tag',
      text: tag.name,
      url: `/tag/${tag.slug}`,
      category: '标签',
      color: tag.color,
    })))

    // 去重和排序
    const uniqueSuggestions = suggestions.filter((suggestion, index, self) =>
      index === self.findIndex((s) => s.text === suggestion.text)
    ).slice(0, parseInt(limit))

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success({
        query,
        suggestions: uniqueSuggestions,
      })),
    }
  } catch (error) {
    console.error('Suggestions error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取搜索建议失败')),
    }
  }
})

// 热门搜索
exports.popular = withDatabase(async (event, context, prisma) => {
  try {
    const params = event.queryStringParameters || {}
    const { limit = 10 } = params

    // 获取热门文章
    const popularArticles = await prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
      },
      select: {
        title: true,
        slug: true,
        viewCount: true,
        createdAt: true,
      },
      orderBy: {
        viewCount: 'desc',
      },
      take: Math.floor(parseInt(limit) / 2),
    })

    // 获取最新文章
    const recentArticles = await prisma.article.findMany({
      where: {
        status: 'PUBLISHED',
      },
      select: {
        title: true,
        slug: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: Math.ceil(parseInt(limit) / 2),
    })

    // 合并并去重
    const allArticles = [...popularArticles, ...recentArticles]
    const uniqueArticles = allArticles.filter((article, index, self) =>
      index === self.findIndex((a) => a.slug === article.slug)
    ).slice(0, parseInt(limit))

    const popularSearches = uniqueArticles.map(article => ({
      type: 'article',
      text: article.title,
      url: `/article/${article.slug}`,
      category: '热门文章',
      metadata: {
        viewCount: article.viewCount,
        createdAt: article.createdAt,
      },
    }))

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success({
        searches: popularSearches,
        updated: new Date().toISOString(),
      })),
    }
  } catch (error) {
    console.error('Popular searches error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('获取热门搜索失败')),
    }
  }
})