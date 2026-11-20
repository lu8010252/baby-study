/**
 * 投影 / 老 Android WebView 兼容构建配置。
 *
 * 不动原 vite.config.ts，只在其结果上叠加：
 *   1. 降低 JS 语法与 CSS 目标（es2015 / chrome51），避免老内核 SyntaxError 白屏；
 *   2. 关闭 modulePreload；
 *   3. 注入 ES5 白屏诊断浮层，任何脚本错误直接显示在屏幕上。
 *
 * 用法：npx vite build --config vite.projector.config.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type ConfigEnv, type Plugin, type UserConfig } from 'vite'
import base from './vite.config'

const overlayHtml = readFileSync(resolve(process.cwd(), 'scripts/projector-error-overlay.html'), 'utf-8')

function projectorErrorOverlay(): Plugin {
  return {
    name: 'projector-error-overlay',
    enforce: 'post',
    transformIndexHtml(html: string) {
      return html.includes('</head>') ? html.replace('</head>', `${overlayHtml}</head>`) : `${overlayHtml}${html}`
    },
  }
}

export default defineConfig(async (env: ConfigEnv): Promise<UserConfig> => {
  const resolved = (
    typeof base === 'function'
      ? await (base as unknown as (e: ConfigEnv) => UserConfig | Promise<UserConfig>)(env)
      : base
  ) as UserConfig

  return {
    ...resolved,
    plugins: [...(resolved.plugins ?? []), projectorErrorOverlay()],
    build: {
      ...(resolved.build ?? {}),
      target: 'es2015',
      cssTarget: 'chrome51',
      modulePreload: false,
    },
  }
})
