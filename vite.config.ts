import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import legacy from '@vitejs/plugin-legacy'
import postcssCascadeLayers from '@csstools/postcss-cascade-layers'
import postcssIsPseudoClass from '@csstools/postcss-is-pseudo-class'
import postcssColorMixFunction from '@csstools/postcss-color-mix-function'

const appVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version as string

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    react(),
    tailwindcss(),
    // 酒店投影大多是 Android 8.0，系统 WebView 固定为 Chrome 62 且无法升级。
    // plugin-legacy 会生成 legacy 包，并注入内置检测脚本：Chrome 62 解析不了
    // import.meta / 可选链时不会置位 __vite_is_modern_browser，从而回退到 SystemJS 包。
    legacy({
      targets: ['chrome 61'],
      polyfills: [
        'es.array.at',
        'es.array.flat',
        'es.array.flat-map',
        'es.aggregate-error',
        'es.object.from-entries',
        'es.object.has-own',
        'es.promise.all-settled',
        'es.promise.any',
        'es.string.match-all',
        'es.string.replace-all',
        'es.string.trim-start',
        'es.string.trim-end',
        'es.symbol.description',
      ],
    }),
  ],
  css: {
    // Tailwind 4 默认输出 @layer / :is() / color-mix()，Chrome 62 全部不支持
    // （不认识 @layer 时会整块丢弃，等于样式全丢），这里在构建期降级
    postcss: {
      plugins: [
        postcssCascadeLayers(),
        postcssIsPseudoClass(),
        postcssColorMixFunction(),
      ],
    },
  },
  base: './',
  build: {
    cssTarget: 'chrome61',
    outDir: 'dist',
    assetsDir: 'assets',
  },
  server: {
    port: 3000,
    open: true,
  },
})
