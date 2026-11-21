import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

// 手机扫码设置(原生插件 ScanSetupPlugin.java):电视上临时开一个局域网网页服务。
export interface ScanSetupPlugin {
  start(options: { config: string }): Promise<{ url: string }>
  stop(): Promise<void>
  addListener(eventName: 'setup', listener: (data: Record<string, unknown>) => void): Promise<PluginListenerHandle>
}

export const ScanSetup = registerPlugin<ScanSetupPlugin>('ScanSetup')
