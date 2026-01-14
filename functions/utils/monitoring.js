// EdgeOne函数监控和日志工具
const config = require('../config')

class Logger {
  constructor(context = {}) {
    this.context = context
    this.requestId = this.generateRequestId()
  }

  generateRequestId() {
    return Math.random().toString(36).substr(2, 9)
  }

  formatMessage(level, message, meta = {}) {
    return {
      requestId: this.requestId,
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message,
      ...this.context,
      ...meta,
    }
  }

  debug(message, meta = {}) {
    console.log(JSON.stringify(this.formatMessage('debug', message, meta)))
  }

  info(message, meta = {}) {
    console.log(JSON.stringify(this.formatMessage('info', message, meta)))
  }

  warn(message, meta = {}) {
    console.warn(JSON.stringify(this.formatMessage('warn', message, meta)))
  }

  error(message, meta = {}) {
    console.error(JSON.stringify(this.formatMessage('error', message, meta)))
  }
}

class Metrics {
  constructor() {
    this.counters = new Map()
    this.timers = new Map()
    this.gauges = new Map()
  }

  // 计数器
  increment(name, value = 1, tags = {}) {
    const key = this.buildKey(name, tags)
    this.counters.set(key, (this.counters.get(key) || 0) + value)
  }

  // 计时器
  startTimer(name, tags = {}) {
    const key = this.buildKey(name, tags)
    this.timers.set(key, {
      start: Date.now(),
      tags,
    })
  }

  endTimer(name, tags = {}) {
    const key = this.buildKey(name, tags)
    const timer = this.timers.get(key)
    if (timer) {
      const duration = Date.now() - timer.start
      this.timers.delete(key)
      return duration
    }
    return 0
  }

  // 仪表盘
  setGauge(name, value, tags = {}) {
    const key = this.buildKey(name, tags)
    this.gauges.set(key, value)
  }

  buildKey(name, tags) {
    const tagString = Object.entries(tags)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join(',')
    return tagString ? `${name}{${tagString}}` : name
  }

  // 获取所有指标
  getAll() {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      timers: Array.from(this.timers.entries()).map(([key, timer]) => ({
        key,
        ...timer,
        duration: Date.now() - timer.start,
      })),
    }
  }

  // 重置所有指标
  reset() {
    this.counters.clear()
    this.timers.clear()
    this.gauges.clear()
  }
}

class AlertManager {
  constructor() {
    this.rules = new Map()
    this.activeAlerts = new Map()
  }

  addRule(name, rule) {
    this.rules.set(name, rule)
  }

  evaluate(metrics) {
    const alerts = []

    for (const [name, rule] of this.rules) {
      try {
        const isTriggered = rule.condition(metrics)

        if (isTriggered && !this.activeAlerts.has(name)) {
          // 新告警
          this.activeAlerts.set(name, {
            name,
            severity: rule.severity || 'warning',
            message: rule.message || `告警 ${name} 触发`,
            timestamp: new Date().toISOString(),
            metadata: rule.metadata || {},
          })
          alerts.push(this.activeAlerts.get(name))
        } else if (!isTriggered && this.activeAlerts.has(name)) {
          // 告警恢复
          this.activeAlerts.delete(name)
          alerts.push({
            name,
            severity: 'info',
            message: `告警 ${name} 恢复`,
            timestamp: new Date().toISOString(),
            resolved: true,
          })
        }
      } catch (error) {
        console.error(`Error evaluating alert rule ${name}:`, error)
      }
    }

    return alerts
  }

  getActiveAlerts() {
    return Array.from(this.activeAlerts.values())
  }
}

class PerformanceMonitor {
  constructor() {
    this.metrics = new Metrics()
    this.alertManager = new AlertManager()
    this.setupDefaultAlerts()
  }

  setupDefaultAlerts() {
    // 高错误率告警
    this.alertManager.addRule('high_error_rate', {
      condition: (metrics) => {
        const totalRequests = metrics.counters['requests_total'] || 0
        const errorRequests = metrics.counters['requests_error'] || 0
        return totalRequests > 100 && (errorRequests / totalRequests) > 0.05
      },
      message: '错误率超过5%',
      severity: 'critical',
    })

    // 响应时间告警
    this.alertManager.addRule('slow_response', {
      condition: (metrics) => {
        const avgResponseTime = metrics.gauges['avg_response_time'] || 0
        return avgResponseTime > 5000
      },
      message: '平均响应时间超过5秒',
      severity: 'warning',
    })

    // 内存使用告警
    this.alertManager.addRule('high_memory', {
      condition: (metrics) => {
        const memoryUsage = metrics.gauges['memory_usage'] || 0
        return memoryUsage > 0.8
      },
      message: '内存使用率超过80%',
      severity: 'warning',
    })
  }

  // 请求开始
  startRequest(event) {
    const requestId = Math.random().toString(36).substr(2, 9)
    this.metrics.startTimer('request_duration')
    this.metrics.increment('requests_total')

    return {
      requestId,
      startTime: Date.now(),
    }
  }

  // 请求结束
  endRequest(requestContext, statusCode, error = null) {
    const duration = this.metrics.endTimer('request_duration')

    // 记录响应时间
    this.metrics.setGauge('avg_response_time', duration)

    // 记录状态码
    this.metrics.increment(`responses_${statusCode}`)

    // 记录错误
    if (error || statusCode >= 400) {
      this.metrics.increment('requests_error')
    }

    // 记录路径
    if (requestContext.path) {
      const cleanPath = requestContext.path.replace(/\d+/g, ':id')
      this.metrics.increment(`requests_path_${cleanPath}`)
    }

    return {
      duration,
      statusCode,
      requestId: requestContext.requestId,
    }
  }

  // 数据库操作监控
  recordDatabaseOperation(operation, duration, error = null) {
    this.metrics.increment('db_operations_total', 1, { operation })
    this.metrics.setGauge('db_operation_duration', duration, { operation })

    if (error) {
      this.metrics.increment('db_operations_error', 1, { operation })
    }
  }

  // 系统资源监控
  recordSystemMetrics() {
    const memUsage = process.memoryUsage()
    const cpuUsage = process.cpuUsage()

    // 内存使用率（假设总内存为512MB）
    const memoryUsageRatio = memUsage.heapUsed / (512 * 1024 * 1024)
    this.metrics.setGauge('memory_usage', memoryUsageRatio)

    this.metrics.setGauge('memory_heap', memUsage.heapUsed)
    this.metrics.setGauge('memory_external', memUsage.external)

    // CPU使用率
    this.metrics.setGauge('cpu_user', cpuUsage.user)
    this.metrics.setGauge('cpu_system', cpuUsage.system)
  }

  // 生成监控报告
  generateReport() {
    this.recordSystemMetrics()

    const metrics = this.metrics.getAll()
    const alerts = this.alertManager.evaluate(metrics)
    const activeAlerts = this.alertManager.getActiveAlerts()

    return {
      timestamp: new Date().toISOString(),
      metrics,
      alerts,
      activeAlerts,
      summary: {
        totalRequests: metrics.counters['requests_total'] || 0,
        errorRate: this.calculateErrorRate(metrics),
        avgResponseTime: metrics.gauges['avg_response_time'] || 0,
        memoryUsage: metrics.gauges['memory_usage'] || 0,
        activeAlertsCount: activeAlerts.length,
      },
    }
  }

  calculateErrorRate(metrics) {
    const total = metrics.counters['requests_total'] || 0
    const errors = metrics.counters['requests_error'] || 0
    return total > 0 ? errors / total : 0
  }
}

// 请求监控中间件
const createMonitoringMiddleware = () => {
  const monitor = new PerformanceMonitor()

  return (handler) => {
    return async (event, context) => {
      const logger = new Logger({
        function: context.functionName,
        requestId: context.requestId,
        version: context.functionVersion,
      })

      const requestContext = monitor.startRequest(event)
      logger.info('请求开始', {
        method: event.httpMethod || event.requestContext?.httpMethod,
        path: event.path || event.requestContext?.path,
        userAgent: event.headers?.['user-agent'],
        ip: event.requestContext?.identity?.sourceIp,
      })

      const startTime = Date.now()

      try {
        const result = await handler(event, context, monitor, logger)

        const responseTime = Date.now() - startTime
        const response = monitor.endRequest(requestContext, result.statusCode)

        logger.info('请求完成', {
          statusCode: result.statusCode,
          responseTime,
          requestId: requestContext.requestId,
        })

        // 添加监控头
        result.headers = {
          ...result.headers,
          'X-Request-ID': requestContext.requestId,
          'X-Response-Time': `${responseTime}ms`,
        }

        return result
      } catch (error) {
        const responseTime = Date.now() - startTime
        const response = monitor.endRequest(requestContext, 500, error)

        logger.error('请求失败', {
          error: error.message,
          stack: error.stack,
          responseTime,
          requestId: requestContext.requestId,
        })

        return {
          statusCode: 500,
          headers: {
            'Content-Type': 'application/json',
            'X-Request-ID': requestContext.requestId,
            'X-Response-Time': `${responseTime}ms`,
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Credentials': 'true',
          },
          body: JSON.stringify({
            success: false,
            error: {
              code: 'INTERNAL_ERROR',
              message: 'Internal Server Error',
              requestId: requestContext.requestId,
            },
            timestamp: new Date().toISOString(),
          }),
        }
      }
    }
  }
}

module.exports = {
  Logger,
  Metrics,
  AlertManager,
  PerformanceMonitor,
  createMonitoringMiddleware,
}