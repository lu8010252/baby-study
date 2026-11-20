export interface ShapeDef { id: string; name: string }
export interface ColorDef { id: string; name: string; hex: number }

export const SHAPES: ShapeDef[] = [
  { id: 'circle', name: '圆形' },
  { id: 'square', name: '方形' },
  { id: 'triangle', name: '三角形' },
  { id: 'star', name: '星星' },
  { id: 'heart', name: '爱心' },
]

export const COLORS: ColorDef[] = [
  { id: 'red', name: '红色', hex: 0xE5484D },
  { id: 'yellow', name: '黄色', hex: 0xF5C518 },
  { id: 'blue', name: '蓝色', hex: 0x3E8EDE },
  { id: 'green', name: '绿色', hex: 0x3FB950 },
  { id: 'orange', name: '橙色', hex: 0xF08C2E },
  { id: 'purple', name: '紫色', hex: 0x8E5BD6 },
  { id: 'pink', name: '粉色', hex: 0xF472B6 },
]

export const shapeKey = (shapeId: string, colorId: string) => `shape-${shapeId}-${colorId}`
