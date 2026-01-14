// 基础类型定义
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: any
  }
  meta?: {
    pagination?: PaginationMeta
    timestamp: string
    version: string
  }
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

// 用户相关类型
export interface User {
  id: string
  username: string
  email: string
  role: 'admin'
  createdAt: string
  updatedAt: string
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface AuthResponse {
  token: string
  refreshToken: string
  user: User
}

// 文章相关类型
export interface Article {
  id: string
  title: string
  content: string
  contentType: 'markdown' | 'html'
  excerpt?: string
  status: 'draft' | 'published'
  categoryId?: string
  category?: Category
  tags: Tag[]
  author: User
  viewCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateArticleData {
  title: string
  content: string
  contentType: 'markdown' | 'html'
  excerpt?: string
  categoryId?: string
  tagIds: string[]
  status: 'draft' | 'published'
}

export interface UpdateArticleData extends Partial<CreateArticleData> {
  id: string
}

export interface ArticleFilter {
  page?: number
  limit?: number
  categoryId?: string
  tagId?: string
  status?: 'draft' | 'published'
  search?: string
}

// 分类相关类型
export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  parentId?: string
  parent?: Category
  children?: Category[]
  articleCount?: number
  createdAt: string
  updatedAt: string
}

export interface CreateCategoryData {
  name: string
  slug?: string
  description?: string
  parentId?: string
}

// 标签相关类型
export interface Tag {
  id: string
  name: string
  slug: string
  color?: string
  articleCount?: number
  createdAt: string
}

export interface CreateTagData {
  name: string
  slug?: string
  color?: string
}

// 搜索相关类型
export interface SearchResult {
  article: Article
  relevanceScore: number
  matchedFields: string[]
}

export interface SearchParams {
  q: string
  categoryId?: string
  tagIds?: string[]
  page?: number
  limit?: number
}

// 评论相关类型（Twikoo）
export interface CommentConfig {
  envId: string
  region?: string
  version?: string
}

// 编辑器相关类型
export interface EditorContent {
  html: string
  markdown: string
  plainText: string
}

export interface EditorConfig {
  mode: 'markdown' | 'html' | 'preview'
  toolbar: ToolbarConfig
  autoSave: boolean
  autoSaveInterval: number
}

export interface ToolbarConfig {
  bold: boolean
  italic: boolean
  heading: boolean
  code: boolean
  link: boolean
  image: boolean
  quote: boolean
  list: boolean
  table: boolean
}

// UI相关类型
export interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
  persistent?: boolean
}

export interface LoadingState {
  isLoading: boolean
  message?: string
}

// 配置相关类型
export interface SiteConfig {
  title: string
  description: string
  author: string
  url: string
  logo?: string
  favicon?: string
  socialLinks?: SocialLink[]
  analytics?: AnalyticsConfig
}

export interface SocialLink {
  platform: 'github' | 'twitter' | 'email' | 'weibo'
  url: string
  icon?: string
}

export interface AnalyticsConfig {
  googleAnalyticsId?: string
  baiduAnalyticsId?: string
}