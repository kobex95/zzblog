// 数据库种子文件
import { PrismaClient, Role, ContentType, ArticleStatus, ConfigType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('开始数据库种子数据初始化...')

  // 创建管理员用户
  const adminPassword = await bcrypt.hash('admin123456', 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@example.com',
      password: adminPassword,
      role: Role.ADMIN,
    },
  })

  console.log('管理员用户创建成功:', admin)

  // 创建示例分类
  const techCategory = await prisma.category.upsert({
    where: { slug: 'technology' },
    update: {},
    create: {
      name: '技术',
      slug: 'technology',
      description: '技术相关的文章',
    },
  })

  const lifeCategory = await prisma.category.upsert({
    where: { slug: 'life' },
    update: {},
    create: {
      name: '生活',
      slug: 'life',
      description: '生活感悟和随笔',
    },
  })

  console.log('分类创建成功:', { techCategory, lifeCategory })

  // 创建示例标签
  const tags = await Promise.all([
    prisma.tag.upsert({
      where: { slug: 'vuejs' },
      update: {},
      create: {
        name: 'Vue.js',
        slug: 'vuejs',
        color: '#42b883',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'typescript' },
      update: {},
      create: {
        name: 'TypeScript',
        slug: 'typescript',
        color: '#3178c6',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'edgeone' },
      update: {},
      create: {
        name: 'EdgeOne',
        slug: 'edgeone',
        color: '#ff6b35',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'nodejs' },
      update: {},
      create: {
        name: 'Node.js',
        slug: 'nodejs',
        color: '#339933',
      },
    }),
  ])

  console.log('标签创建成功:', tags)

  // 创建示例文章
  const sampleArticles = [
    {
      title: '欢迎使用EdgeOne博客系统',
      content: `# 欢迎使用EdgeOne博客系统

这是一个基于EdgeOne平台构建的现代化博客系统，采用Vue.js全栈架构，提供高性能的内容发布和管理体验。

## 主要特性

- 🚀 **Vue.js全栈** - 前后端统一技术栈，开发效率高
- 🌍 **EdgeOne边缘计算** - 全球CDN加速，低延迟访问
- 💾 **Turso分布式数据库** - SQLite兼容，高性能边缘数据库
- 💬 **Twikoo评论系统** - 轻量级评论解决方案
- 🎨 **响应式设计** - 完美适配移动端和桌面端

## 技术栈

### 前端
- Vue 3 + TypeScript
- Pinia状态管理
- Tailwind CSS样式
- Vite构建工具

### 后端
- Node.js + Express
- Prisma ORM
- JWT身份验证
- Redis缓存

### 部署
- EdgeOne边缘计算平台
- Turso数据库
- 自动化CI/CD

祝您使用愉快！`,
      contentType: ContentType.MARKDOWN,
      status: ArticleStatus.PUBLISHED,
      excerpt: '欢迎使用EdgeOne博客系统，这是一个基于EdgeOne平台构建的现代化博客系统。',
      categoryId: techCategory.id,
      authorId: admin.id,
      tagIds: [tags[0].id, tags[2].id], // Vue.js, EdgeOne
    },
    {
      title: 'TypeScript最佳实践指南',
      content: `# TypeScript最佳实践指南

TypeScript为JavaScript添加了静态类型检查，让我们编写更安全、更可维护的代码。

## 类型定义

### 基础类型
\`\`\`typescript
const name: string = 'hello'
const age: number = 25
const isActive: boolean = true
\`\`\`

### 接口定义
\`\`\`typescript
interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'user'
}
\`\`\`

## 高级特性

### 泛型
泛型让我们可以编写可重用的组件：

\`\`\`typescript
function identity<T>(arg: T): T {
  return arg
}
\`\`\`

### 类型守卫
\`\`\`typescript
function isString(value: unknown): value is string {
  return typeof value === 'string'
}
\`\`\`

通过合理使用TypeScript，我们可以显著提高代码质量和开发效率。`,
      contentType: ContentType.MARKDOWN,
      status: ArticleStatus.PUBLISHED,
      excerpt: 'TypeScript最佳实践指南，包含类型定义、高级特性等实用内容。',
      categoryId: techCategory.id,
      authorId: admin.id,
      tagIds: [tags[1].id], // TypeScript
    },
    {
      title: '我的第一篇博客',
      content: `# 我的第一篇博客

这是我第一次使用这个博客系统发布文章，感觉非常棒！

## 系统特点

1. 界面简洁美观
2. 功能强大完善
3. 性能优秀

## 使用体验

整个写作过程非常流畅，支持Markdown语法，让我可以专注于内容创作。

期待在这里分享更多有趣的内容！`,
      contentType: ContentType.MARKDOWN,
      status: ArticleStatus.PUBLISHED,
      excerpt: '我的第一篇博客，分享使用这个博客系统的美好体验。',
      categoryId: lifeCategory.id,
      authorId: admin.id,
      tagIds: [],
    },
  ]

  const createdArticles = await Promise.all(
    sampleArticles.map(async (article, index) => {
      const created = await prisma.article.create({
        data: {
          title: article.title,
          content: article.content,
          contentType: article.contentType,
          status: article.status,
          excerpt: article.excerpt,
          categoryId: article.categoryId,
          authorId: article.authorId,
          publishedAt: new Date(),
        },
      })

      // 创建文章标签关联
      if (article.tagIds.length > 0) {
        await prisma.articleTag.createMany({
          data: article.tagIds.map(tagId => ({
            articleId: created.id,
            tagId,
          })),
        })
      }

      return created
    })
  )

  console.log('示例文章创建成功:', createdArticles)

  // 创建系统配置
  const systemConfigs = [
    {
      key: 'site_title',
      value: 'EdgeOne博客系统',
      type: ConfigType.STRING,
    },
    {
      key: 'site_description',
      value: '基于EdgeOne平台的现代化博客系统',
      type: ConfigType.STRING,
    },
    {
      key: 'site_author',
      value: 'EdgeOne Blog Team',
      type: ConfigType.STRING,
    },
    {
      key: 'posts_per_page',
      value: '10',
      type: ConfigType.NUMBER,
    },
    {
      key: 'enable_comments',
      value: 'true',
      type: ConfigType.BOOLEAN,
    },
    {
      key: 'twikoo_env_id',
      value: '',
      type: ConfigType.STRING,
    },
  ]

  await Promise.all(
    systemConfigs.map(config =>
      prisma.systemConfig.upsert({
        where: { key: config.key },
        update: { value: config.value, type: config.type },
        create: config,
      })
    )
  )

  console.log('系统配置创建成功')

  console.log('数据库种子数据初始化完成！')
}

main()
  .catch((e) => {
    console.error('种子数据初始化失败:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })