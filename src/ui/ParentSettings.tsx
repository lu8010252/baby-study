import { Capacitor } from '@capacitor/core'
import qrcode from 'qrcode-generator'
import { useEffect, useRef, useState } from 'react'
import { AGE_BANDS } from '../config/ageBands'
import { audioManager } from '../audio/AudioManager'
import { getAzureConfig, getLastAzureError, saveAzureConfig } from '../audio/azureTts'
import { ScanSetup } from '../native/scanSetup'
import { useGameStore } from '../store/gameStore'
import {
  fetchChildren,
  flushQueue,
  getPendingCount,
  getStarConfig,
  saveStarConfig,
  type StarChild,
} from '../sync/starHouse'

const BACK_KEYS = new Set(['Escape', 'GoBack', 'BrowserBack'])
const OK_KEYS = new Set(['Enter', 'NumpadEnter', 'Select', 'OK'])

// 电视遥控器在旧 WebView 里 key 可能是空的,按键码兜底(安卓:19上 20下 21左 22右 23中 66回车)
function keyOf(event: KeyboardEvent) {
  const code = event.keyCode
  if (code === 19) return 'ArrowUp'
  if (code === 20) return 'ArrowDown'
  if (code === 21) return 'ArrowLeft'
  if (code === 22) return 'ArrowRight'
  if (code === 23 || code === 66 || code === 13) return 'Enter'
  return event.key
}

// 家长设置:年龄档 + 星星屋积分对接。遥控器上下键在各项间移动,确认键点按钮,
// 输入框里用电视输入法或手机扫码输入,方向键上下仍可换项。
export function ParentSettings() {
  const open = useGameStore((state) => state.settingsOpen)
  const setOpen = useGameStore((state) => state.setSettingsOpen)
  const ageBand = useGameStore((state) => state.ageBand)
  const setAgeBand = useGameStore((state) => state.setAgeBand)
  const rootRef = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState('')
  const [password, setPassword] = useState('')
  const [points, setPoints] = useState('5')
  const [enabled, setEnabled] = useState(false)
  const [childId, setChildId] = useState<number | null>(null)
  const [childName, setChildName] = useState('')
  const [children, setChildren] = useState<StarChild[]>([])
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(0)
  const [azureEnabled, setAzureEnabled] = useState(true)
  const [azureRegion, setAzureRegion] = useState('')
  const [azureVoice, setAzureVoice] = useState('')
  const [azureKey, setAzureKey] = useState('')
  const [azureStatus, setAzureStatus] = useState('')
  const [code, setCode] = useState('')
  const [scanQr, setScanQr] = useState('')
  const [scanUrl, setScanUrl] = useState('')
  const [scanStatus, setScanStatus] = useState('')
  const stopScanRef = useRef<() => void>(() => {})
  const [codeStatus, setCodeStatus] = useState('')

  useEffect(() => {
    if (!open) return
    const azure = getAzureConfig()
    setAzureEnabled(azure.enabled)
    setAzureRegion(azure.region)
    setAzureVoice(azure.voice)
    setAzureKey(azure.key)
    setAzureStatus('')
    const config = getStarConfig()
    setUrl(config.url)
    setPassword(config.password)
    setPoints(String(config.pointsPerRound))
    setEnabled(config.enabled)
    setChildId(config.childId)
    setChildName(config.childName)
    setChildren([])
    setStatus('')
    setPending(getPendingCount())
    window.setTimeout(() => rootRef.current?.querySelector<HTMLElement>('[data-nav]')?.focus(), 30)
  }, [open])

  useEffect(() => {
    if (open) return
    stopScanRef.current()
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      // 设置页开着时,按键只给设置页,不能漏给后面的游戏画面
      event.stopImmediatePropagation()
      if (event.type === 'keyup') return // 按下时已处理,松开只拦住不再处理,否则一次按键会移动两次
      const key = keyOf(event)
      if (BACK_KEYS.has(key)) {
        event.preventDefault()
        setOpen(false)
        return
      }
      const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-nav]') ?? [])
      const current = items.indexOf(document.activeElement as HTMLElement)
      const inInput = document.activeElement instanceof HTMLInputElement
      let step = 0
      if (key === 'ArrowDown') step = 1
      else if (key === 'ArrowUp') step = -1
      else if (!inInput && key === 'ArrowRight') step = 1
      else if (!inInput && key === 'ArrowLeft') step = -1
      else if (inInput && OK_KEYS.has(key)) step = 1
      else if (!inInput && OK_KEYS.has(key) && document.activeElement instanceof HTMLButtonElement) {
        // 遥控器确认键:自己点击当前按钮,不依赖 WebView 默认行为
        event.preventDefault()
        if (event.type === 'keydown' && !event.repeat) document.activeElement.click()
        return
      }
      if (step !== 0 && items.length > 0) {
        event.preventDefault()
        const next = (current + step + items.length) % items.length
        items[next].focus()
        items[next].scrollIntoView({ block: 'nearest' })
      }
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('keyup', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKey, true)
    }
  }, [open, setOpen])

  if (!open) return null

  const parsedPoints = Math.max(0, Math.min(100, Math.floor(Number(points) || 0)))

  const persist = (patch: Partial<ReturnType<typeof getStarConfig>> = {}) =>
    saveStarConfig({ url: url.trim(), password, pointsPerRound: parsedPoints, enabled, childId, childName, ...patch })

  const focusSoon = (selector: string) =>
    window.setTimeout(() => rootRef.current?.querySelector<HTMLElement>(selector)?.focus(), 60)

  const connect = async () => {
    if (busy) return
    setBusy(true)
    setStatus('正在连接星星屋…')
    try {
      const config = persist()
      const list = await fetchChildren(config)
      setChildren(list)
      setStatus(list.length > 0 ? '连接成功，请选择要加分的孩子。' : '连接成功，但星星屋里还没有孩子。')
      if (list.length > 0) focusSoon('[data-child]')
    } catch (error) {
      setStatus(`连接失败：${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setBusy(false)
    }
  }

  const choose = (child: StarChild) => {
    setChildId(child.id)
    setChildName(child.name)
    setEnabled(true)
    persist({ childId: child.id, childName: child.name, enabled: true })
    setStatus(`已选择 ${child.name}，答完一轮会自动加 ${parsedPoints} 分。`)
  }

  const persistAzure = (patch: Partial<ReturnType<typeof getAzureConfig>> = {}) =>
    saveAzureConfig({ enabled: azureEnabled, region: azureRegion, voice: azureVoice, key: azureKey, ...patch })

  const testAzure = async () => {
    persistAzure()
    setAzureStatus('正在请求 Azure…')
    const error = await audioManager.testAzure('你好，小朋友，我们一起学习吧')
    setAzureStatus(error ? `朗读失败：${error}` : '朗读正常，已保存。')
  }

  const toggleAzure = () => {
    const next = !azureEnabled
    setAzureEnabled(next)
    persistAzure({ enabled: next })
  }

  const save = () => {
    persist()
    persistAzure()
    setStatus('已保存。')
    void flushQueue().then(() => setPending(getPendingCount()))
  }

  const makeCode = () => {
    const star = getStarConfig()
    const azure = getAzureConfig()
    const payload = {
      v: 1,
      star: { url: url.trim() || star.url, password: password || star.password, pointsPerRound: parsedPoints },
      azure: { enabled: azureEnabled, region: azureRegion || azure.region, voice: azureVoice || azure.voice, key: azureKey || azure.key },
    }
    try {
      setCode(btoa(unescape(encodeURIComponent(JSON.stringify(payload)))))
      setCodeStatus('已生成，请复制上面这串字符。')
    } catch {
      setCodeStatus('生成失败')
    }
  }

  const applyPayload = (payload: Record<string, any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (payload.ageBand && AGE_BANDS.some((band) => band.id === payload.ageBand)) setAgeBand(payload.ageBand)
    if (payload.star) {
      const star = payload.star
      const nextPoints = Number(star.pointsPerRound) || 5
      setUrl(star.url ?? '')
      setPassword(star.password ?? '')
      setPoints(String(nextPoints))
      saveStarConfig({ url: star.url ?? '', password: star.password ?? '', pointsPerRound: nextPoints })
    }
    if (payload.azure) {
      const azure = payload.azure
      setAzureEnabled(azure.enabled !== false)
      setAzureRegion(azure.region ?? '')
      setAzureVoice(azure.voice ?? '')
      setAzureKey(azure.key ?? '')
      saveAzureConfig({ enabled: azure.enabled !== false, region: azure.region ?? '', voice: azure.voice ?? '', key: azure.key ?? '' })
    }
  }

  const importCode = () => {
    try {
      const payload = JSON.parse(decodeURIComponent(escape(atob(code.trim()))))
      if (payload?.v !== 1) throw new Error('版本不对')
      applyPayload(payload)
      setCodeStatus('已导入并保存，可以点“测试朗读”或“连接并选择孩子”了。')
    } catch {
      setCodeStatus('配置码不对，请重新复制完整的一串。')
    }
  }

  const stopScan = () => {
    stopScanRef.current()
    stopScanRef.current = () => {}
    setScanUrl('')
    setScanQr('')
  }

  const startScan = async () => {
    if (scanUrl) {
      stopScan()
      setScanStatus('')
      return
    }
    if (!Capacitor.isNativePlatform()) {
      setScanStatus('只有安装在电视/手机上的 App 才能扫码设置。')
      return
    }
    setScanStatus('正在准备二维码…')
    try {
      const star = getStarConfig()
      const azure = getAzureConfig()
      const current = {
        ageBand,
        star: { url: url.trim() || star.url, password: password || star.password, pointsPerRound: parsedPoints },
        azure: { enabled: azureEnabled, region: azureRegion || azure.region, voice: azureVoice || azure.voice, key: azureKey || azure.key },
      }
      const handle = await ScanSetup.addListener('setup', (data) => {
        applyPayload(data)
        setScanStatus('手机已发送，设置已保存。')
      })
      const { url: address } = await ScanSetup.start({ config: JSON.stringify(current) })
      stopScanRef.current = () => {
        void handle.remove()
        void ScanSetup.stop()
      }
      const qr = qrcode(0, 'M')
      qr.addData(address)
      qr.make()
      setScanQr(qr.createDataURL(6, 12))
      setScanUrl(address)
      setScanStatus('用手机相机或微信扫一扫（手机要和电视在同一个 Wi-Fi）。')
    } catch (error) {
      setScanStatus(`无法开启扫码设置：${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  const toggleEnabled = () => {
    const next = !enabled
    setEnabled(next)
    persist({ enabled: next })
  }

  return (
    <div className="parent-settings" role="dialog" aria-label="家长设置">
      <div className="parent-settings__panel" ref={rootRef}>
        <header>
          <h2>家长设置</h2>
          <span>版本 v{__APP_VERSION__}</span>
        </header>

        <section>
          <h3>孩子的年龄档</h3>
          <div className="parent-settings__row">
            {AGE_BANDS.map((band) => (
              <button
                key={band.id}
                data-nav
                className={band.id === ageBand ? 'is-active' : ''}
                onClick={() => setAgeBand(band.id)}
              >
                {band.label}
              </button>
            ))}
          </div>
          <p>{AGE_BANDS.find((band) => band.id === ageBand)?.hint}</p>
        </section>

        <section>
          <h3>手机扫码设置（推荐）</h3>
          <div className="parent-settings__row">
            <button data-nav className={scanUrl ? 'is-active' : ''} onClick={() => void startScan()}>
              {scanUrl ? '关闭二维码' : '显示二维码'}
            </button>
          </div>
          {scanQr && (
            <div style={{ textAlign: 'center' }}>
              <img src={scanQr} alt="扫码设置二维码" style={{ width: 220, height: 220, imageRendering: 'pixelated', background: '#fff', padding: 8, borderRadius: 8 }} />
              <p style={{ wordBreak: 'break-all' }}>{scanUrl}</p>
            </div>
          )}
          <p>{scanStatus || '手机扫码后在手机上填星星屋地址、Azure Key 等，点“发送到电视”就自动保存，不用遥控器打字。'}</p>
        </section>

        <section>
          <h3>星星屋积分对接</h3>
          <label>
            星星屋地址
            <input data-nav value={url} onChange={(event) => setUrl(event.target.value)} placeholder="例如 https://star.example.com" inputMode="url" autoCapitalize="off" />
          </label>
          <label>
            家庭密码
            <input data-nav type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <label>
            每答完一轮加几分
            <input data-nav value={points} onChange={(event) => setPoints(event.target.value)} inputMode="numeric" />
          </label>
          <div className="parent-settings__row">
            <button data-nav onClick={() => void connect()} aria-busy={busy}>{busy ? '正在连接…' : '连接并选择孩子'}</button>
            <button data-nav className={enabled ? 'is-active' : ''} onClick={toggleEnabled}>
              {enabled ? '积分同步：已开启' : '积分同步：已关闭'}
            </button>
          </div>
          {children.length > 0 && (
            <div className="parent-settings__row">
              {children.map((child) => (
                <button key={child.id} data-nav data-child className={child.id === childId ? 'is-active' : ''} onClick={() => choose(child)}>
                  {child.name} · {child.points} 分
                </button>
              ))}
            </div>
          )}
          <p>
            {childId !== null ? `当前加分对象：${childName || `孩子 ${childId}`}` : '还没有选择孩子。'}
            {pending > 0 ? ` · 有 ${pending} 条记录等联网后补发` : ''}
          </p>
        </section>

        <section>
          <h3>朗读（微软 Azure 语音）</h3>
          <label>
            Azure 区域（例如 japaneast）
            <input data-nav value={azureRegion} onChange={(event) => setAzureRegion(event.target.value)} autoCapitalize="off" />
          </label>
          <label>
            中文音色（可留空）
            <input data-nav value={azureVoice} onChange={(event) => setAzureVoice(event.target.value)} placeholder="zh-CN-XiaoxiaoNeural" autoCapitalize="off" />
          </label>
          <label>
            Azure Key
            <input data-nav type="password" value={azureKey} onChange={(event) => setAzureKey(event.target.value)} autoCapitalize="off" />
          </label>
          <div className="parent-settings__row">
            <button data-nav className={azureEnabled ? 'is-active' : ''} onClick={toggleAzure}>
              {azureEnabled ? '微软朗读：已开启' : '微软朗读：已关闭'}
            </button>
            <button data-nav onClick={() => void testAzure()}>测试朗读</button>
          </div>
          <p>{azureStatus || '电视没有中文语音时，填好 Key 就能读题；读不出来时才会退回系统语音。每台设备要各自填一次，或用下面的配置码搬家。'}</p>
          {!azureStatus && getLastAzureError() && <p>上次读题失败原因：{getLastAzureError()}</p>}
        </section>

        <section>
          <h3>配置码（换设备免重填）</h3>
          <div className="parent-settings__row">
            <button data-nav onClick={makeCode}>生成配置码</button>
            <button data-nav onClick={importCode}>导入配置码</button>
          </div>
          <label>
            配置码（在手机上生成后复制，到电视上粘贴/扫码输入，再点“导入配置码”）
            <input data-nav value={code} onChange={(event) => setCode(event.target.value)} autoCapitalize="off" />
          </label>
          <p>{codeStatus || '配置码里包含星星屋地址/密码和 Azure Key，只发给自己的设备。'}</p>
        </section>

        {status && <p className="parent-settings__status">{status}</p>}

        <footer>
          <button data-nav onClick={save}>保存</button>
          <button data-nav onClick={() => setOpen(false)}>关闭</button>
        </footer>
      </div>
    </div>
  )
}
