// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2436-1534
// source=components/common/choice-card-group/choice-card.tsx
// component=ChoiceCard
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<ChoiceCard value="PUBLIC" title="공개" description="찾기에 나오고 누구나 신청할 수 있어요" />`,
  imports: ['import { ChoiceCard } from "@/components/common/choice-card-group/choice-card"'],
  id: 'choice-card',
  metadata: { nestable: true },
}
