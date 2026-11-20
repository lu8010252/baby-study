// 星星屋(lu8010252/star-house)积分对接。
// 用星星屋已有的接口:POST /api/login 取令牌,POST /api/ext/score 加分(extId 幂等),
// POST /api/study 写学习记录,GET /api/ext/children 读孩子列表。
// 网络不通时先排队,下次有网自动补发;同一个 extId 重发不会重复加分。
// 注意:Android 版靠 CapacitorHttp 走原生请求才能访问局域网/任意域名(见 capacitor.config.ts)。

const CONFIG_KEY = 'xingya-star-house'
const QUEUE_KEY = 'xingya-star-house-queue'
const MAX_QUEUE = 300
const TIMEOUT_MS = 8000

export interface StarConfig {
  enabled: boolean
  url: string
  password: string
  childId: number | null
  childName: string
  pointsPerRound: number
  deviceId: string
}

export interface StarChild {
  id: number
  name: string
  points: number
}

interface QueueItem {
  kind: 'score' | 'study'
  path: string
  body: Record<string, unknown>
  ts: number
}

export interface RoundReport {
  moduleName: string
  correct: number
  attempts: number
}

function randomId() {
  return Math.random().toString(36).slice(2, 10)
}

function defaultConfig(): StarConfig {
  return {
    enabled: false,
    url: '',
    password: '',
    childId: null,
    childName: '',
    pointsPerRound: 5,
    deviceId: `xy-${randomId()}`,
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

export function getStarConfig(): StarConfig {
  const config = readJson<StarConfig>(CONFIG_KEY, defaultConfig())
  if (!config.deviceId) config.deviceId = `xy-${randomId()}`
  return config
}

export function saveStarConfig(patch: Partial<StarConfig>): StarConfig {
  const next = { ...getStarConfig(), ...patch }
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next))
  } catch {
    // 存储被禁用时只在本次运行有效
  }
  token = null
  return next
}

function readQueue(): QueueItem[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeQueue(queue: QueueItem[]) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE)))
  } catch {
    // 忽略
  }
}

export function getPendingCount() {
  return readQueue().length
}

function baseUrl(url: string) {
  const trimmed = url.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`
}

let token: string | null = null
let flushing: Promise<void> | null = null

class NetworkError extends Error {}

async function call(config: StarConfig, path: string, init: { method: string; body?: unknown; auth?: boolean }) {
  const base = baseUrl(config.url)
  if (!base) throw new Error('还没填星星屋地址')
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (init.auth !== false) {
    if (!token) token = await login(config)
    headers['x-token'] = token
    headers['x-from'] = 'app'
  }
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      method: init.method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    })
  } catch (error) {
    throw new NetworkError(error instanceof Error ? error.message : '连接失败')
  } finally {
    window.clearTimeout(timer)
  }
  if (response.status === 401 && init.auth !== false) {
    token = null
    throw new Error('密码不对或登录失效')
  }
  const text = await response.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!response.ok) {
    const message = (data as { error?: string } | null)?.error
    throw new Error(message || `星星屋返回 ${response.status}`)
  }
  return data
}

async function login(config: StarConfig): Promise<string> {
  const data = await call(config, '/api/login', { method: 'POST', body: { password: config.password }, auth: false })
  const value = (data as { token?: string } | null)?.token
  if (!value) throw new Error('登录没有返回令牌')
  return value
}

export async function fetchChildren(config: StarConfig = getStarConfig()): Promise<StarChild[]> {
  token = null
  const data = await call(config, '/api/ext/children', { method: 'GET' })
  return Array.isArray(data) ? (data as StarChild[]) : []
}

function sendItem(config: StarConfig, item: QueueItem) {
  return call(config, item.path, { method: 'POST', body: item.body })
}

export function flushQueue(): Promise<void> {
  if (flushing) return flushing
  flushing = (async () => {
    const config = getStarConfig()
    if (!config.enabled || !config.url || config.childId === null) return
    for (;;) {
      const queue = readQueue()
      if (queue.length === 0) return
      try {
        await sendItem(config, queue[0])
      } catch (error) {
        if (error instanceof NetworkError) return // 没网,下次再发
        // 其他错误(例如孩子被删除)丢掉这一条,免得堵住后面的
        console.warn('[star-house] 丢弃无法提交的记录', error)
      }
      // 发送期间可能又有新记录排进队尾,所以重新读一遍再去掉已处理的第一条
      writeQueue(readQueue().slice(1))
    }
  })().finally(() => {
    flushing = null
  })
  return flushing
}

let sequence = 0

// 一轮答完:加分 + 写一条学习记录。没开启对接时什么都不做。
export function reportRound(report: RoundReport) {
  const config = getStarConfig()
  if (!config.enabled || !config.url || config.childId === null) return
  const now = Date.now()
  const queue = readQueue()
  const extId = `${config.deviceId}-${now}-${sequence += 1}`.slice(0, 80)
  if (config.pointsPerRound > 0) {
    queue.push({
      kind: 'score',
      path: '/api/ext/score',
      body: {
        childId: config.childId,
        delta: config.pointsPerRound,
        extId,
        source: 'xingya',
        reason: `星芽·${report.moduleName} 答对${report.correct}题`.slice(0, 40),
      },
      ts: now,
    })
  }
  queue.push({
    kind: 'study',
    path: '/api/study',
    body: {
      childId: config.childId,
      subject: '学习乐园',
      kind: report.moduleName.slice(0, 10),
      score: `${report.correct}/${report.attempts}`.slice(0, 10),
      note: `星芽奇旅 v${__APP_VERSION__}`,
    },
    ts: now,
  })
  writeQueue(queue)
  void flushQueue()
}
