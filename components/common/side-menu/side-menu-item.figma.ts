// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2496-10238
// source=components/common/side-menu/side-menu-item.tsx
// component=SideMenuItem
import figma from 'figma'
const instance = figma.selectedInstance

const label = instance.getString('label')
const isSelected = instance.getEnum('active', {
  true: true,
  false: false,
})

export default {
  example: figma.code`<SideMenuItem label="${label}" href={href}${isSelected ? ' isSelected' : ''} />`,
  imports: ['import { SideMenuItem } from "@/components/common/side-menu/side-menu-item"'],
  id: 'side-menu-item',
  metadata: { nestable: true },
}
