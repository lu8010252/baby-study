import { useEffect, useRef, useState } from 'react'
import { AGE_BANDS } from '../config/ageBands'
import { audioManager } from '../audio/AudioManager'
import { getAzureConfig, saveAzureConfig } from '../audio/azureTts'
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
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      // 设置页开着时,按键只给设置页,不能漏给后面的游戏画面
      event.stopImmediatePropagation()
      if (BACK_KEYS.has(event.key)) {
        event.preventDefault()
        setOpen(false)
        return
      }
      const items = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-nav]') ?? [])
      const current = items.indexOf(document.activeElement as HTMLElement)
      const inInput = document.activeElement instanceof HTMLInputElement
      let step = 0
      if (event.key === 'ArrowDown') step = 1
      else if (event.key === 'ArrowUp') step = -1
      else if (!inInput && event.key === 'ArrowRight') step = 1
      else if (!inInput && event.key === 'ArrowLeft') step = -1
      else if (inInput && event.key === 'Enter') step = 1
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

  const connect = async () => {
    setBusy(true)
    setStatus('正在连接星星屋…')
    try {
      const config = persist()
      const list = await fetchChildren(config)
      setChildren(list)
      setStatus(list.length > 0 ? '连接成功，请选择要加分的孩子。' : '连接成功，但星星屋里还没有孩子。')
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
            <button data-nav onClick={() => void connect()} disabled={busy}>连接并选择孩子</button>
            <button data-nav className={enabled ? 'is-active' : ''} onClick={toggleEnabled}>
              {enabled ? '积分同步：已开启' : '积分同步：已关闭'}
            </button>
          </div>
          {children.length > 0 && (
            <div className="parent-settings__row">
              {children.map((child) => (
                <button key={child.id} data-nav className={child.id === childId ? 'is-active' : ''} onClick={() => choose(child)}>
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
          <p>{azureStatus || '电视没有中文语音时，填好 Key 就能读题；读不出来时才会退回系统语音。'}</p>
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
