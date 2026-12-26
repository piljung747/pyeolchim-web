// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2493-8075
// source=components/common/setting-section-card/setting-section-row.tsx
// component=SettingSectionRow
import figma from 'figma'
const instance = figma.selectedInstance

const title = instance.getString('title')
const isDescriptionVisible = instance.getBoolean('show-description')
const description = instance.getString('description')
const isToggleVisible = instance.getBoolean('show-toggle')
const isActionVisible = instance.getBoolean('show-action')

const toggle = instance.findInstance('toggle')
let toggleCode
if (isToggleVisible && toggle && toggle.type === 'INSTANCE') {
  toggleCode = toggle.executeTemplate().example
}

const action = instance.findInstance('action')
let actionCode
if (isActionVisible && action && action.type === 'INSTANCE') {
  actionCode = action.executeTemplate().example
}

export default {
  example: figma.code`<SettingSectionRow title="${title}"${isDescriptionVisible ? figma.code` description="${description}"` : ''}>
  ${toggleCode ?? ''}${actionCode ?? ''}
</SettingSectionRow>`,
  imports: ['import { SettingSectionRow } from "@/components/common/setting-section-card/setting-section-row"'],
  id: 'setting-section-row',
  metadata: { nestable: true },
}
