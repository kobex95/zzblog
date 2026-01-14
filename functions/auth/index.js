// 认证函数
const bcrypt = require('bcryptjs')
const { ApiResponse, JwtUtils } = require('../utils')
const { withDatabase, DatabaseService } = require('../utils/database')

// 用户登录
exports.login = withDatabase(async (event, context, prisma) => {
  const db = new DatabaseService(prisma)

  try {
    const { username, password } = JSON.parse(event.body)

    // 查找用户
    const user = await db.findUserByEmail(username)
    if (!user) {
      return {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.unauthorized('用户名或密码错误')),
      }
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.unauthorized('用户名或密码错误')),
      }
    }

    // 生成令牌
    const tokenPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    }

    const token = JwtUtils.generateToken(tokenPayload)
    const refreshToken = JwtUtils.generateRefreshToken(tokenPayload)

    // 返回用户信息（不包含密码）
    const { password: _, ...userInfo } = user

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success({
        token,
        refreshToken,
        user: userInfo,
      }, '登录成功')),
    }
  } catch (error) {
    console.error('Login error:', error)
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.error('登录失败')),
    }
  }
})

// 刷新令牌
exports.refreshToken = withDatabase(async (event, context, prisma) => {
  try {
    const { refreshToken } = JSON.parse(event.body)

    // 验证刷新令牌
    const decoded = JwtUtils.verifyToken(refreshToken)

    // 生成新的访问令牌
    const tokenPayload = {
      id: decoded.id,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role,
    }

    const newToken = JwtUtils.generateToken(tokenPayload)
    const newRefreshToken = JwtUtils.generateRefreshToken(tokenPayload)

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success({
        token: newToken,
        refreshToken: newRefreshToken,
      }, '令牌刷新成功')),
    }
  } catch (error) {
    console.error('Refresh token error:', error)
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.unauthorized('刷新令牌无效')),
    }
  }
})

// 获取当前用户信息
exports.me = withDatabase(async (event, context, prisma) => {
  try {
    // 从请求头获取令牌
    const token = event.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.unauthorized('缺少访问令牌')),
      }
    }

    // 验证令牌
    const decoded = JwtUtils.verifyToken(token)
    const db = new DatabaseService(prisma)

    // 获取用户信息
    const user = await db.findUserByEmail(decoded.email)
    if (!user) {
      return {
        statusCode: 404,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.notFound('用户不存在')),
      }
    }

    // 返回用户信息（不包含密码）
    const { password: _, ...userInfo } = user

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.success(userInfo)),
    }
  } catch (error) {
    console.error('Get user error:', error)
    return {
      statusCode: 401,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify(ApiResponse.unauthorized('令牌无效')),
    }
  }
})

// 用户登出
exports.logout = async (event, context) => {
  // 在函数环境中，登出主要是清除客户端的令牌
  // 服务端可以维护一个黑名单（如果需要）
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': 'true',
    },
    body: JSON.stringify(ApiResponse.success(null, '登出成功')),
  }
}

// 认证中间件
const authenticate = (handler) => {
  return async (event, context, prisma) => {
    try {
      const token = event.headers.authorization?.replace('Bearer ', '')
      if (!token) {
        return {
          statusCode: 401,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
          },
          body: JSON.stringify(ApiResponse.unauthorized('缺少访问令牌')),
        }
      }

      const decoded = JwtUtils.verifyToken(token)
      event.user = decoded

      return await handler(event, context, prisma)
    } catch (error) {
      console.error('Authentication error:', error)
      return {
        statusCode: 401,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Credentials': 'true',
        },
        body: JSON.stringify(ApiResponse.unauthorized('令牌无效')),
      }
    }
  }
}

// 权限检查中间件
const authorize = (roles = []) => {
  return (handler) => {
    return async (event, context, prisma) => {
      if (!event.user) {
        return {
          statusCode: 401,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
          },
          body: JSON.stringify(ApiResponse.unauthorized('未认证')),
        }
      }

      if (roles.length > 0 && !roles.includes(event.user.role)) {
        return {
          statusCode: 403,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
          },
          body: JSON.stringify(ApiResponse.forbidden('权限不足')),
        }
      }

      return await handler(event, context, prisma)
    }
  }
}

module.exports = {
  login: exports.login,
  refreshToken: exports.refreshToken,
  me: exports.me,
  logout: exports.logout,
  authenticate,
  authorize,
}