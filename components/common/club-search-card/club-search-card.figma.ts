// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2456-2666
// source=components/common/club-search-card/club-search-card.tsx
// component=ClubSearchCard
import figma from 'figma'
// 글자 속성(text · text-2 · date-and-location · participant-count)은 코드에서 응답 club 하나로 만들어져 props 가 없으므로 뺀다

const instance = figma.selectedInstance

const media = instance.getEnum('media', {
  photo: 'photo',
  book: 'book',
})

export default {
  example: figma.code`<ClubSearchCard club={club} media="${media}" />`,
  imports: ['import { ClubSearchCard } from "@/components/common/club-search-card/club-search-card"'],
  id: 'club-search-card',
  metadata: { nestable: true },
}
