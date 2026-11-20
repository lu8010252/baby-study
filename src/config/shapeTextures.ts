import Phaser from 'phaser'
import { COLORS, SHAPES, shapeKey } from './shapes.ts'

const SIZE = 160

function starPoints(): Phaser.Math.Vector2[] {
  const points: Phaser.Math.Vector2[] = []
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? 74 : 32
    const angle = -Math.PI / 2 + (i * Math.PI) / 5
    points.push(new Phaser.Math.Vector2(SIZE / 2 + Math.cos(angle) * radius, SIZE / 2 + 4 + Math.sin(angle) * radius))
  }
  return points
}

function heartPoints(): Phaser.Math.Vector2[] {
  const points: Phaser.Math.Vector2[] = []
  for (let i = 0; i < 64; i += 1) {
    const t = (i / 64) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    points.push(new Phaser.Math.Vector2(SIZE / 2 + x * 4.4, SIZE / 2 - 4 - y * 4.4))
  }
  return points
}

// 形状图在启动时用 Graphics 现画,不需要图片文件。
export function createShapeTextures(scene: Phaser.Scene) {
  const graphics = scene.make.graphics({ x: 0, y: 0 }, false)
  for (const color of COLORS) {
    for (const shape of SHAPES) {
      const key = shapeKey(shape.id, color.id)
      if (scene.textures.exists(key)) continue
      graphics.clear()
      graphics.fillStyle(color.hex, 1)
      graphics.lineStyle(6, 0xFFFFFF, 0.9)
      if (shape.id === 'circle') {
        graphics.fillCircle(SIZE / 2, SIZE / 2, 70)
      } else if (shape.id === 'square') {
        graphics.fillRoundedRect(14, 14, SIZE - 28, SIZE - 28, 18)
      } else if (shape.id === 'triangle') {
        graphics.fillTriangle(SIZE / 2, 12, SIZE - 8, SIZE - 20, 8, SIZE - 20)
      } else if (shape.id === 'star') {
        graphics.fillPoints(starPoints(), true)
      } else {
        graphics.fillPoints(heartPoints(), true)
      }
      graphics.generateTexture(key, SIZE, SIZE)
    }
  }
  graphics.destroy()
}
