// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2461-2773
// source=components/common/section-empty/section-empty.tsx
// component=SectionEmpty
import figma from 'figma'

const instance = figma.selectedInstance

const title = instance.getString('title')
const isDescriptionVisible = instance.getBoolean('show-description')
const description = instance.getString('description')

export default {
  example: figma.code`<SectionEmpty title="${title}"${isDescriptionVisible ? figma.code` description="${description}"` : ''} />`,
  imports: ['import { SectionEmpty } from "@/components/common/section-empty/section-empty"'],
  id: 'section-empty',
  metadata: { nestable: true },
}
