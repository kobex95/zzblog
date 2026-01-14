// EdgeOne函数工具类
const config = require('../config')

// 统一响应格式
class ApiResponse {
  static success(data = null, message = 'Success') {
    return {
      success: true,
      data,
      message,
      timestamp: new Date().toISOString(),
    }
  }

  static error(message = 'Internal Server Error', code = 'INTERNAL_ERROR', details = null) {
    return {
      success: false,
      error: {
        code,
        message,
        details,
      },
      timestamp: new Date().toISOString(),
    }
  }

  static validation(errors) {
    return {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: errors,
      },
      timestamp: new Date().toISOString(),
    }
  }

  static notFound(message = 'Resource not found') {
    return {
      success: false,
      error: {
        code: 'NOT_FOUND',
        message,
      },
      timestamp: new Date().toISOString(),
    }
  }

  static unauthorized(message = 'Unauthorized') {
    return {
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message,
      },
      timestamp: new Date().toISOString(),
    }
  }

  static forbidden(message = 'Forbidden') {
    return {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message,
      },
      timestamp: new Date().toISOString(),
    }
  }
}

// JWT工具类
const jwt = require('jsonwebtoken')

class JwtUtils {
  static generateToken(payload, expiresIn = config.env.JWT_EXPIRES_IN) {
    return jwt.sign(payload, config.env.JWT_SECRET, { expiresIn })
  }

  static verifyToken(token) {
    try {
      return jwt.verify(token, config.env.JWT_SECRET)
    } catch (error) {
      throw new Error('Invalid token')
    }
  }

  static generateRefreshToken(payload) {
    return jwt.sign(payload, config.env.JWT_SECRET, { expiresIn: '30d' })
  }
}

// CORS中间件
const cors = require('cors')

const corsMiddleware = cors({
  origin: config.security.cors.origins,
  credentials: config.security.cors.credentials,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
})

// 安全中间件
const helmet = require('helmet')

const securityMiddleware = helmet({
  contentSecurityPolicy: config.security.helmet.contentSecurityPolicy,
  crossOriginEmbedderPolicy: false,
})

// 限流中间件
const rateLimit = require('express-rate-limit')

const rateLimitMiddleware = rateLimit({
  windowMs: config.security.rateLimit.windowMs,
  max: config.security.rateLimit.max,
  message: ApiResponse.error('请求过于频繁，请稍后再试', 'RATE_LIMIT_EXCEEDED'),
  standardHeaders: true,
  legacyHeaders: false,
})

// 请求日志中间件
const loggerMiddleware = (req, res, next) => {
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start
    console.log({
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
      timestamp: new Date().toISOString(),
    })
  })

  next()
}

// 错误处理中间件
const errorHandler = (error, req, res, next) => {
  console.error('Error:', error)

  if (error.name === 'ValidationError') {
    return res.status(400).json(ApiResponse.validation(error.details))
  }

  if (error.name === 'UnauthorizedError') {
    return res.status(401).json(ApiResponse.unauthorized(error.message))
  }

  if (error.name === 'ForbiddenError') {
    return res.status(403).json(ApiResponse.forbidden(error.message))
  }

  if (error.name === 'NotFoundError') {
    return res.status(404).json(ApiResponse.notFound(error.message))
  }

  // 默认服务器错误
  res.status(500).json(ApiResponse.error(
    config.env.NODE_ENV === 'production' ? 'Internal Server Error' : error.message,
    'INTERNAL_ERROR',
    config.env.NODE_ENV === 'development' ? error.stack : null
  ))
}

// 404处理中间件
const notFoundHandler = (req, res) => {
  res.status(404).json(ApiResponse.notFound(`Route ${req.method} ${req.path} not found`))
}

// 验证中间件
const validator = require('validator')

const validateBody = (schema) => {
  return (req, res, next) => {
    const errors = []

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field]

      // 必填验证
      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`)
        continue
      }

      // 如果字段不存在且不是必填，跳过其他验证
      if (value === undefined) {
        continue
      }

      // 类型验证
      if (rules.type && typeof value !== rules.type) {
        errors.push(`${field} must be of type ${rules.type}`)
      }

      // 长度验证
      if (rules.minLength && value.length < rules.minLength) {
        errors.push(`${field} must be at least ${rules.minLength} characters`)
      }

      if (rules.maxLength && value.length > rules.maxLength) {
        errors.push(`${field} must be no more than ${rules.maxLength} characters`)
      }

      // 邮箱验证
      if (rules.email && !validator.isEmail(value)) {
        errors.push(`${field} must be a valid email`)
      }

      // 自定义验证
      if (rules.custom && !rules.custom(value)) {
        errors.push(`${field} is invalid`)
      }
    }

    if (errors.length > 0) {
      return res.status(400).json(ApiResponse.validation(errors))
    }

    next()
  }
}

module.exports = {
  ApiResponse,
  JwtUtils,
  corsMiddleware,
  securityMiddleware,
  rateLimitMiddleware,
  loggerMiddleware,
  errorHandler,
  notFoundHandler,
  validateBody,
}