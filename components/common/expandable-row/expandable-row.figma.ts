// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2492-7944
// source=components/common/expandable-row/expandable-row.tsx
// component=ExpandableRow
import figma from 'figma'
const instance = figma.selectedInstance

const title = instance.getString('title')
const infoText = instance.getString('meta')
const body = instance.getString('body')
const isBadgeVisible = instance.getBoolean('show-pin')
const isActionsVisible = instance.getBoolean('show-actions')
const isExpanded = instance.getEnum('expanded', {
  true: true,
  false: false,
})

export default {
  example: figma.code`<ExpandableRow
  toggleId={toggleId}
  contentId={contentId}${isBadgeVisible ? figma.code`
  badge={badge}` : ''}
  title="${title}"
  infoText="${infoText}"
  isExpanded={${isExpanded ? 'true' : 'false'}}
  onToggle={onToggle}
>
  <p>${body}</p>${isActionsVisible ? figma.code`
  {actions}` : ''}
</ExpandableRow>`,
  imports: ['import { ExpandableRow } from "@/components/common/expandable-row/expandable-row"'],
  id: 'expandable-row',
  metadata: { nestable: true },
}
