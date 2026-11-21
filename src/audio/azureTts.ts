// 微软 Azure 语音朗读(Speech 服务 REST 接口)。
// 极米等投影的系统没有中文语音包,系统朗读读不出声;这里直接请求 Azure,返回 mp3 再播放。
// Android 版走 CapacitorHttp 原生请求(不受跨域限制),网页版走 fetch。

import { Capacitor, CapacitorHttp } from '@capacitor/core'

const CONFIG_KEY = 'xingya-azure-tts'
const CACHE_LIMIT = 40
const TIMEOUT_MS = 10000

export interface AzureTtsConfig {
  enabled: boolean
  region: string
  voice: string
  key: string
}

const DEFAULT_CONFIG: AzureTtsConfig = {
  enabled: true,
  region: 'japaneast',
  voice: 'zh-CN-XiaoxiaoNeural',
  key: '',
}

// 英语题用英文音色,中文音色(可在设置里改)只管中文。
const ENGLISH_VOICE = 'en-US-JennyNeural'

const cache = new Map<string, string>()
let lastError = ''

/** 最近一次 Azure 朗读失败的原因(设置页显示,方便排查电视上没声音)。 */
export function getLastAzureError() {
  return lastError
}
export function setLastAzureError(message: string) {
  lastError = message
}

function describeError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  if (/resolve host|ENOTFOUND|UnknownHost/i.test(message)) return `连不上 Azure，域名解析失败（${message}）`
  if (/timed? ?out|timeout/i.test(message)) return `连 Azure 超时（${message}）`
  if (/SSL|certificate|trust anchor|handshake/i.test(message)) return `证书校验失败，请检查这台设备的日期时间（${message}）`
  return message
}

export function getAzureConfig(): AzureTtsConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY)
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : { ...DEFAULT_CONFIG }
  } catch {
    return { ...DEFAULT_CONFIG }
  }
}

export function saveAzureConfig(patch: Partial<AzureTtsConfig>): AzureTtsConfig {
  const next = { ...getAzureConfig(), ...patch }
  next.region = next.region.trim().toLowerCase()
  next.voice = next.voice.trim()
  next.key = next.key.trim()
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next))
  } catch {
    // 存储被禁用时只在本次运行有效
  }
  cache.clear()
  return next
}

export function isAzureReady(config = getAzureConfig()) {
  return config.enabled && config.key.length > 0 && config.region.length > 0
}

function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildSsml(text: string, language: string, voice: string, rate: number) {
  // 朗读语速:1 为正常。幼儿题目稍慢一点更听得清,限制在 -30% ~ +10%。
  const percent = Math.max(-30, Math.min(10, Math.round((rate - 1) * 100)))
  const prosody = `${percent >= 0 ? '+' : ''}${percent}%`
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${language}">`
    + `<voice name="${voice}"><prosody rate="${prosody}">${escapeXml(text)}</prosody></voice></speak>`
}

function bufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x2000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(index, index + chunk)))
  }
  return btoa(binary)
}

function base64ToBytes(base64: string) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

// Azure 的 riff WAV 头旧 WebView 解析不了,所以直接要原始 PCM,自己补 44 字节标准 WAV 头。
const PCM_SAMPLE_RATE = 16000
const PCM_CHANNELS = 1
const PCM_BITS = 16

function wrapPcmAsWav(pcm: Uint8Array) {
  const header = new ArrayBuffer(44)
  const view = new DataView(header)
  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index))
  }
  const blockAlign = PCM_CHANNELS * (PCM_BITS / 8)
  write(0, 'RIFF')
  view.setUint32(4, 36 + pcm.length, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, PCM_CHANNELS, true)
  view.setUint32(24, PCM_SAMPLE_RATE, true)
  view.setUint32(28, PCM_SAMPLE_RATE * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, PCM_BITS, true)
  write(36, 'data')
  view.setUint32(40, pcm.length, true)
  const wav = new Uint8Array(44 + pcm.length)
  wav.set(new Uint8Array(header), 0)
  wav.set(pcm, 44)
  return wav
}

export type AzureFormat = 'mp3' | 'wav'
const WAV_KEY = 'xingya-azure-wav'

// 有的电视/投影的旧 WebView 播不了 mp3,这时改用 WAV(PCM),并记住这台设备。
export function isWavPreferred() {
  try {
    return localStorage.getItem(WAV_KEY) === '1'
  } catch {
    return false
  }
}
export function setWavPreferred(on: boolean) {
  try {
    localStorage.setItem(WAV_KEY, on ? '1' : '0')
  } catch {
    // 忽略
  }
}

async function requestAudio(config: AzureTtsConfig, ssml: string, format: AzureFormat): Promise<string> {
  const mime = format === 'wav' ? 'audio/wav' : 'audio/mpeg'
  const url = `https://${config.region}.tts.speech.microsoft.com/cognitiveservices/v1`
  const headers = {
    'Ocp-Apim-Subscription-Key': config.key,
    'Content-Type': 'application/ssml+xml',
    'X-Microsoft-OutputFormat': format === 'wav' ? 'raw-16khz-16bit-mono-pcm' : 'audio-16khz-64kbitrate-mono-mp3',
  }

  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.request({
      url,
      method: 'POST',
      headers,
      data: ssml,
      responseType: 'blob',
      connectTimeout: TIMEOUT_MS,
      readTimeout: TIMEOUT_MS,
    })
    if (response.status < 200 || response.status >= 300) throw new Error(describeStatus(response.status))
    if (typeof response.data !== 'string' || response.data.length === 0) throw new Error('Azure 没有返回声音数据')
    const raw = base64ToBytes(response.data)
    const audio = format === 'wav' ? wrapPcmAsWav(raw) : raw
    return `data:${mime};base64,${bufferToBase64(audio.buffer as ArrayBuffer)}`
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = window.setTimeout(() => controller?.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(url, { method: 'POST', headers, body: ssml, signal: controller?.signal })
    if (!response.ok) throw new Error(describeStatus(response.status))
    const raw = new Uint8Array(await response.arrayBuffer())
    const audio = format === 'wav' ? wrapPcmAsWav(raw) : raw
    return `data:${mime};base64,${bufferToBase64(audio.buffer as ArrayBuffer)}`
  } finally {
    window.clearTimeout(timer)
  }
}

function describeStatus(status: number) {
  if (status === 401 || status === 403) return 'Key 或区域不对(401/403)'
  if (status === 429) return 'Azure 请求太频繁(429)'
  return `Azure 返回错误 ${status}`
}

/** 合成一句话,返回可直接给 Audio 播放的 data: 地址。同一句话重复读会走缓存。 */
export async function synthesizeAzure(text: string, language: string, rate: number, format: AzureFormat = 'mp3'): Promise<string> {
  try {
    const source = await synthesizeAzureInner(text, language, rate, format)
    lastError = ''
    return source
  } catch (error) {
    lastError = describeError(error)
    throw new Error(lastError)
  }
}

async function synthesizeAzureInner(text: string, language: string, rate: number, format: AzureFormat): Promise<string> {
  const config = getAzureConfig()
  if (!isAzureReady(config)) throw new Error('这台设备还没填 Azure Key(每台设备要各自填一次)')
  const isEnglish = language.toLowerCase().startsWith('en')
  const voice = isEnglish ? ENGLISH_VOICE : (config.voice || DEFAULT_CONFIG.voice)
  const cacheKey = `${format}|${voice}|${rate.toFixed(2)}|${text}`
  const cached = cache.get(cacheKey)
  if (cached) return cached

  const source = await requestAudio(config, buildSsml(text, language, voice, rate), format)
  if (cache.size >= CACHE_LIMIT) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(cacheKey, source)
  return source
}
