import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.xingya.kidslearning',
  appName: '星芽奇旅',
  webDir: 'dist',
  plugins: {
    // 星星屋对接走原生网络请求:不受浏览器跨域限制,也能访问局域网 http 地址
    CapacitorHttp: { enabled: true },
  },
}

export default config
