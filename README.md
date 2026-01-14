# EdgeOne博客系统

一个基于EdgeOne平台的现代化博客系统，采用Vue.js全栈架构，集成Turso数据库和Twikoo评论系统，提供高性能的内容发布和管理体验。

## ✨ 特性

- 🚀 **Vue.js全栈架构** - 前后端统一技术栈，开发效率高
- 🌍 **EdgeOne边缘计算** - 全球CDN加速，低延迟访问
- 💾 **Turso分布式数据库** - SQLite兼容，高性能边缘数据库
- 🎨 **响应式设计** - 完美适配移动端和桌面端
- 💬 **Twikoo评论系统** - 轻量级评论解决方案
- 🔐 **JWT身份验证** - 安全的管理员认证系统
- ✏️ **混合编辑器** - 支持Markdown和富文本编辑
- 🏷️ **智能分类标签** - 完整的内容分类和标签管理
- 🔍 **高效搜索** - 基于分类标签的快速内容发现
- 🛡️ **安全防护** - 全面的安全防护机制
- 📊 **性能监控** - 完善的日志和监控系统

## 🛠️ 技术栈

### 前端
- **Vue 3** - 渐进式JavaScript框架
- **TypeScript** - 类型安全的JavaScript
- **Pinia** - 现代状态管理
- **Vue Router** - 官方路由管理器
- **Tailwind CSS** - 实用优先的CSS框架
- **Vite** - 快速构建工具
- **Axios** - HTTP客户端
- **Marked.js** - Markdown解析器
- **Twikoo** - 评论系统

### 后端
- **Node.js** - JavaScript运行时
- **Express.js** - Web应用框架
- **TypeScript** - 类型安全
- **Prisma** - 现代数据库工具包
- **JWT** - 身份验证令牌
- **bcryptjs** - 密码加密
- **Winston** - 日志管理
- **Redis** - 内存缓存（可选）

### 数据库
- **Turso** - SQLite兼容的分布式数据库
- **Prisma ORM** - 现代数据库访问层

### 部署
- **EdgeOne** - 腾讯云边缘计算平台
- **CI/CD** - 自动化构建和部署

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- Git

### 安装步骤

1. **克隆项目**
```bash
git clone https://github.com/your-username/edgeone-blog-system.git
cd edgeone-blog-system
```

2. **安装依赖**
```bash
npm run install:all
```

3. **配置环境变量**
```bash
cp .env.example .env
# 编辑.env文件，配置数据库和其他环境变量
```

4. **设置数据库**
```bash
npm run db:setup
```

5. **启动开发服务器**
```bash
npm run dev
```

访问 http://localhost:5173 查看前端，http://localhost:3000 查看后端API。

## 📦 项目结构

```
edgeone-blog-system/
├── frontend/                 # Vue.js前端应用
│   ├── src/
│   │   ├── components/      # Vue组件
│   │   ├── views/          # 页面组件
│   │   ├── stores/         # Pinia状态管理
│   │   ├── router/         # 路由配置
│   │   ├── utils/          # 工具函数
│   │   └── types/          # TypeScript类型定义
│   └── package.json
├── backend/                  # Node.js后端API
│   ├── src/
│   │   ├── controllers/    # 控制器
│   │   ├── routes/         # 路由定义
│   │   ├── services/       # 业务逻辑
│   │   ├── middleware/     # 中间件
│   │   ├── utils/          # 工具函数
│   │   └── types/          # TypeScript类型定义
│   ├── prisma/             # 数据库模式
│   └── package.json
├── docs/                    # 项目文档
├── edgeone.yml             # EdgeOne部署配置
├── .env.example            # 环境变量示例
└── README.md
```

## 🎯 开发指南

### 开发命令

```bash
# 安装所有依赖
npm run install:all

# 启动开发环境
npm run dev

# 构建生产版本
npm run build

# 运行测试
npm run test

# 代码检查
npm run lint

# 代码格式化
npm run format

# 数据库操作
npm run db:setup    # 初始化数据库
npm run db:reset    # 重置数据库
```

### 代码规范

项目使用ESLint和Prettier进行代码规范检查：

- **ESLint** - 代码质量检查
- **Prettier** - 代码格式化
- **Husky** - Git钩子管理
- **lint-staged** - 提交前代码检查

### 分支管理

- `main` - 生产分支
- `develop` - 开发分支
- `feature/*` - 功能分支
- `hotfix/*` - 热修复分支

## 🚀 部署到EdgeOne

### 准备工作

1. 注册腾讯云EdgeOne账号
2. 创建Turso数据库
3. 配置环境变量

### 部署步骤

1. **构建应用**
```bash
npm run build
```

2. **配置EdgeOne**
```bash
edgeone login
edgeone init
```

3. **部署**
```bash
npm run deploy
```

4. **配置域名**
在EdgeOne控制台配置自定义域名和SSL证书。

### 环境变量配置

生产环境需要配置以下环境变量：

```bash
NODE_ENV=production
DATABASE_URL=libsql://your-blog-db.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGINS=https://your-domain.com
TWIKOO_ENV_ID=your-twikoo-env-id
```

## 📚 API文档

### 认证接口

```
POST /api/auth/login      # 用户登录
POST /api/auth/logout     # 用户登出
POST /api/auth/refresh   # 刷新令牌
GET  /api/auth/me        # 获取当前用户信息
```

### 文章接口

```
GET    /api/articles     # 获取文章列表
GET    /api/articles/:id # 获取文章详情
POST   /api/articles     # 创建文章
PUT    /api/articles/:id # 更新文章
DELETE /api/articles/:id # 删除文章
```

### 分类接口

```
GET    /api/categories     # 获取分类列表
GET    /api/categories/:id # 获取分类详情
POST   /api/categories     # 创建分类
PUT    /api/categories/:id # 更新分类
DELETE /api/categories/:id # 删除分类
```

### 标签接口

```
GET    /api/tags     # 获取标签列表
GET    /api/tags/:id # 获取标签详情
POST   /api/tags     # 创建标签
PUT    /api/tags/:id # 更新标签
DELETE /api/tags/:id # 删除标签
```

## 🧪 测试

```bash
# 运行所有测试
npm run test

# 运行前端测试
npm run test:frontend

# 运行后端测试
npm run test:backend

# 生成测试覆盖率报告
npm run test:coverage
```

## 📊 监控和日志

### 日志系统

项目使用Winston进行日志管理：

- **控制台输出** - 开发环境
- **文件日志** - 生产环境
- **错误日志** - 单独记录
- **访问日志** - HTTP请求记录

### 性能监控

- **响应时间** - API响应时间监控
- **错误率** - 应用错误统计
- **资源使用** - 服务器资源监控
- **用户行为** - 页面访问统计

## 🤝 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

### 提交规范

使用[Conventional Commits](https://www.conventionalcommits.org/)规范：

```
feat: 新功能
fix: 修复bug
docs: 文档更新
style: 代码格式调整
refactor: 代码重构
test: 测试相关
chore: 构建过程或辅助工具的变动
```

## 📄 许可证

本项目采用MIT许可证 - 查看[LICENSE](LICENSE)文件了解详情。

## 🙏 致谢

- [Vue.js](https://vuejs.org/) - 渐进式JavaScript框架
- [EdgeOne](https://cloud.tencent.com/product/edgeone) - 腾讯云边缘计算平台
- [Turso](https://turso.tech/) - SQLite兼容的分布式数据库
- [Prisma](https://www.prisma.io/) - 现代数据库工具包
- [Twikoo](https://twikoo.js.org/) - 简单易用的评论系统

## 📞 联系方式

- 项目主页: https://github.com/your-username/edgeone-blog-system
- 问题反馈: https://github.com/your-username/edgeone-blog-system/issues
- 邮箱: your-email@example.com

---

⭐ 如果这个项目对你有帮助，请给个Star支持一下！