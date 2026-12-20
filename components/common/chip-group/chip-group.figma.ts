// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2423-817
// source=components/common/chip-group/chip-group.tsx
// component=ChipGroup
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<ChipGroup value={meetingMethod} onValueChange={setMeetingMethod} options={MEETING_METHOD_OPTION_LIST} />`,
  imports: ['import { ChipGroup } from "@/components/common/chip-group/chip-group"'],
  id: 'chip-group',
  metadata: { nestable: true },
}
