import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

// 导入布局组件
import Layout from '@/components/Layout/AppLayout.vue'

// 导入页面组件
const Home = () => import('@/views/Home.vue')
const ArticleDetail = () => import('@/views/ArticleDetail.vue')
const Search = () => import('@/views/Search.vue')
const Category = () => import('@/views/Category.vue')
const Tag = () => import('@/views/Tag.vue')
const Login = () => import('@/views/Login.vue')
const AdminLayout = () => import('@/components/Layout/AdminLayout.vue')
const AdminDashboard = () => import('@/views/Admin/Dashboard.vue')
const AdminArticles = () => import('@/views/Admin/Articles.vue')
const AdminCategories = () => import('@/views/Admin/Categories.vue')
const AdminTags = () => import('@/views/Admin/Tags.vue')
const AdminArticleEditor = () => import('@/views/Admin/ArticleEditor.vue')
const NotFound = () => import('@/views/NotFound.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: Layout,
    children: [
      {
        path: '',
        name: 'Home',
        component: Home,
        meta: {
          title: '首页',
          requiresAuth: false,
        },
      },
      {
        path: 'article/:id',
        name: 'ArticleDetail',
        component: ArticleDetail,
        props: true,
        meta: {
          title: '文章详情',
          requiresAuth: false,
        },
      },
      {
        path: 'search',
        name: 'Search',
        component: Search,
        meta: {
          title: '搜索',
          requiresAuth: false,
        },
      },
      {
        path: 'category/:slug',
        name: 'Category',
        component: Category,
        props: true,
        meta: {
          title: '分类',
          requiresAuth: false,
        },
      },
      {
        path: 'tag/:slug',
        name: 'Tag',
        component: Tag,
        props: true,
        meta: {
          title: '标签',
          requiresAuth: false,
        },
      },
      {
        path: 'login',
        name: 'Login',
        component: Login,
        meta: {
          title: '登录',
          requiresAuth: false,
          hideFromNav: true,
        },
      },
    ],
  },
  {
    path: '/admin',
    component: AdminLayout,
    meta: {
      requiresAuth: true,
    },
    children: [
      {
        path: '',
        name: 'AdminDashboard',
        component: AdminDashboard,
        meta: {
          title: '管理后台',
          requiresAuth: true,
        },
      },
      {
        path: 'articles',
        name: 'AdminArticles',
        component: AdminArticles,
        meta: {
          title: '文章管理',
          requiresAuth: true,
        },
      },
      {
        path: 'articles/new',
        name: 'AdminCreateArticle',
        component: AdminArticleEditor,
        meta: {
          title: '新建文章',
          requiresAuth: true,
        },
      },
      {
        path: 'articles/:id/edit',
        name: 'AdminEditArticle',
        component: AdminArticleEditor,
        props: true,
        meta: {
          title: '编辑文章',
          requiresAuth: true,
        },
      },
      {
        path: 'categories',
        name: 'AdminCategories',
        component: AdminCategories,
        meta: {
          title: '分类管理',
          requiresAuth: true,
        },
      },
      {
        path: 'tags',
        name: 'AdminTags',
        component: AdminTags,
        meta: {
          title: '标签管理',
          requiresAuth: true,
        },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound,
    meta: {
      title: '页面未找到',
      requiresAuth: false,
    },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  },
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  // 设置页面标题
  if (to.meta?.title) {
    document.title = `${to.meta.title} - EdgeOne博客系统`
  }

  // 检查认证状态
  if (to.meta?.requiresAuth) {
    // 这里将添加认证检查逻辑
    const token = localStorage.getItem('token')
    if (!token) {
      next({ name: 'Login', query: { redirect: to.fullPath } })
      return
    }
  }

  next()
})

export default router