import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios'
import type { ApiResponse, LoginCredentials, AuthResponse } from '@/types'

// 创建axios实例
const createApiInstance = (): AxiosInstance => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

  const instance = axios.create({
    baseURL,
    timeout: 30000,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  // 请求拦截器
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => {
      return Promise.reject(error)
    }
  )

  // 响应拦截器
  instance.interceptors.response.use(
    (response: AxiosResponse<ApiResponse>) => {
      return response
    },
    async (error: AxiosError<ApiResponse>) => {
      const originalRequest = error.config as any

      // 处理401未授权错误
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true

        try {
          const refreshToken = localStorage.getItem('refreshToken')
          if (refreshToken) {
            const response = await axios.post<ApiResponse<AuthResponse>>(
              `${baseURL}/auth/refresh`,
              { refreshToken }
            )

            if (response.data.success && response.data.data) {
              const { token: newToken, refreshToken: newRefreshToken } = response.data.data

              localStorage.setItem('token', newToken)
              if (newRefreshToken) {
                localStorage.setItem('refreshToken', newRefreshToken)
              }

              // 重新发送原始请求
              originalRequest.headers.Authorization = `Bearer ${newToken}`
              return instance(originalRequest)
            }
          }
        } catch (refreshError) {
          console.error('Token refresh failed:', refreshError)
        }

        // 刷新失败，清除认证信息
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }

      return Promise.reject(error)
    }
  )

  return instance
}

// API实例
export const api = createApiInstance()

// 通用API方法
export const apiClient = {
  async get<T>(url: string, params?: any): Promise<ApiResponse<T>> {
    try {
      const response = await api.get<ApiResponse<T>>(url, { params })
      return response.data
    } catch (error: any) {
      return this.handleError(error)
    }
  },

  async post<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    try {
      const response = await api.post<ApiResponse<T>>(url, data)
      return response.data
    } catch (error: any) {
      return this.handleError(error)
    }
  },

  async put<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    try {
      const response = await api.put<ApiResponse<T>>(url, data)
      return response.data
    } catch (error: any) {
      return this.handleError(error)
    }
  },

  async delete<T>(url: string): Promise<ApiResponse<T>> {
    try {
      const response = await api.delete<ApiResponse<T>>(url)
      return response.data
    } catch (error: any) {
      return this.handleError(error)
    }
  },

  async patch<T>(url: string, data?: any): Promise<ApiResponse<T>> {
    try {
      const response = await api.patch<ApiResponse<T>>(url, data)
      return response.data
    } catch (error: any) {
      return this.handleError(error)
    }
  },

  handleError(error: any): ApiResponse {
    if (error.response?.data) {
      return error.response.data as ApiResponse
    } else if (error.request) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: '网络请求失败，请检查网络连接',
        },
      }
    } else {
      return {
        success: false,
        error: {
          code: 'REQUEST_ERROR',
          message: error.message || '请求发生错误',
        },
      }
    }
  },
}

// 认证相关API
export const authApi = {
  login: (credentials: LoginCredentials) =>
    apiClient.post<AuthResponse>('/auth/login', credentials),

  logout: () =>
    apiClient.post('/auth/logout'),

  refreshToken: (refreshToken: string) =>
    apiClient.post<AuthResponse>('/auth/refresh', { refreshToken }),

  getCurrentUser: () =>
    apiClient.get('/auth/me'),
}

// 文章相关API
export const articleApi = {
  getArticles: (params?: any) =>
    apiClient.get('/articles', params),

  getArticle: (id: string) =>
    apiClient.get(`/articles/${id}`),

  createArticle: (data: any) =>
    apiClient.post('/articles', data),

  updateArticle: (id: string, data: any) =>
    apiClient.put(`/articles/${id}`, data),

  deleteArticle: (id: string) =>
    apiClient.delete(`/articles/${id}`),

  publishArticle: (id: string) =>
    apiClient.patch(`/articles/${id}/publish`),

  unpublishArticle: (id: string) =>
    apiClient.patch(`/articles/${id}/unpublish`),
}

// 分类相关API
export const categoryApi = {
  getCategories: (params?: any) =>
    apiClient.get('/categories', params),

  getCategory: (id: string) =>
    apiClient.get(`/categories/${id}`),

  createCategory: (data: any) =>
    apiClient.post('/categories', data),

  updateCategory: (id: string, data: any) =>
    apiClient.put(`/categories/${id}`, data),

  deleteCategory: (id: string) =>
    apiClient.delete(`/categories/${id}`),
}

// 标签相关API
export const tagApi = {
  getTags: (params?: any) =>
    apiClient.get('/tags', params),

  getTag: (id: string) =>
    apiClient.get(`/tags/${id}`),

  createTag: (data: any) =>
    apiClient.post('/tags', data),

  updateTag: (id: string, data: any) =>
    apiClient.put(`/tags/${id}`, data),

  deleteTag: (id: string) =>
    apiClient.delete(`/tags/${id}`),
}

// 搜索相关API
export const searchApi = {
  search: (params: any) =>
    apiClient.get('/search', params),

  getSuggestions: (query: string) =>
    apiClient.get('/search/suggestions', { q: query }),
}