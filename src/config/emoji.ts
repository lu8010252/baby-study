// 学习图片统一用 OpenMoji(CC BY-SA 4.0)。文件名取 emoji 的码点,去掉 FE0F 变体选择符,
// 这样 Android 8 之类没有新 emoji 字体的设备(极米投影)也能画出完整图片。
export function emojiHex(emoji: string): string {
  return [...emoji]
    .map((char) => char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0'))
    .filter((hex) => hex !== 'FE0F')
    .join('-')
}

export const emojiKey = (emoji: string) => `om-${emojiHex(emoji)}`
export const emojiPath = (emoji: string) => `assets/openmoji/${emojiHex(emoji)}.svg`
