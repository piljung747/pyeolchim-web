// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2446-2366
// source=components/common/view-type-group/view-type-group.tsx
// component=ViewTypeGroup
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<ViewTypeGroup value={viewType} onValueChange={setViewType} options={UPCOMING_MEETING_VIEW_TYPE_OPTION_LIST} aria-label={HOME_TEXT.UPCOMING_MEETING_VIEW_TYPE} />`,
  imports: ['import { ViewTypeGroup } from "@/components/common/view-type-group/view-type-group"'],
  id: 'view-type-group',
  metadata: { nestable: true },
}
