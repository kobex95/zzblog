import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, LoginCredentials, AuthResponse } from '@/types'
import { authApi } from '@/utils/api'

export const useAuthStore = defineStore('auth', () => {
  // 状态
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const refreshToken = ref<string | null>(localStorage.getItem('refreshToken'))
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // 计算属性
  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')

  // 方法
  const login = async (credentials: LoginCredentials): Promise<boolean> => {
    try {
      isLoading.value = true
      error.value = null

      const response = await authApi.login(credentials)

      if (response.success && response.data) {
        const { token: accessToken, refreshToken: refresh, user: userData } = response.data

        // 保存令牌和用户信息
        token.value = accessToken
        refreshToken.value = refresh
        user.value = userData

        // 持久化到localStorage
        localStorage.setItem('token', accessToken)
        localStorage.setItem('refreshToken', refresh)
        localStorage.setItem('user', JSON.stringify(userData))

        return true
      } else {
        throw new Error(response.error?.message || '登录失败')
      }
    } catch (err: any) {
      error.value = err.message || '登录失败'
      console.error('Login error:', err)
      return false
    } finally {
      isLoading.value = false
    }
  }

  const logout = async () => {
    try {
      if (token.value) {
        await authApi.logout()
      }
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      // 清除所有状态
      user.value = null
      token.value = null
      refreshToken.value = null
      error.value = null

      // 清除localStorage
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      localStorage.removeItem('user')
    }
  }

  const refreshAccessToken = async (): Promise<boolean> => {
    try {
      if (!refreshToken.value) {
        throw new Error('没有刷新令牌')
      }

      const response = await authApi.refreshToken(refreshToken.value)

      if (response.success && response.data) {
        const { token: accessToken, refreshToken: newRefreshToken } = response.data

        token.value = accessToken
        refreshToken.value = newRefreshToken

        localStorage.setItem('token', accessToken)
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken)
        }

        return true
      } else {
        throw new Error(response.error?.message || '刷新令牌失败')
      }
    } catch (err: any) {
      console.error('Refresh token error:', err)
      // 刷新失败，清除所有认证信息
      await logout()
      return false
    }
  }

  const initializeAuth = () => {
    try {
      const storedUser = localStorage.getItem('user')
      if (storedUser && token.value) {
        user.value = JSON.parse(storedUser)
      } else {
        // 如果没有用户信息但有令牌，清除令牌
        if (token.value && !storedUser) {
          logout()
        }
      }
    } catch (err) {
      console.error('Initialize auth error:', err)
      logout()
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    // 状态
    user,
    token,
    refreshToken,
    isLoading,
    error,

    // 计算属性
    isAuthenticated,
    isAdmin,

    // 方法
    login,
    logout,
    refreshAccessToken,
    initializeAuth,
    clearError
  }
})