// Chrome 62（Android 8.0 投影的系统 WebView）没有 AbortController / ResizeObserver，
// core-js 也不覆盖这两个 API，需在应用启动前补上
import 'abortcontroller-polyfill/dist/abortcontroller-polyfill-only'
import ResizeObserverPolyfill from 'resize-observer-polyfill'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/global.css'
import App from './App'

if (!('ResizeObserver' in window)) {
  Object.defineProperty(window, 'ResizeObserver', {
    value: ResizeObserverPolyfill,
    writable: true,
    configurable: true,
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
