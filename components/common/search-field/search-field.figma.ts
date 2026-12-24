// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2446-2718
// source=components/common/search-field/search-field.tsx
// component=SearchField
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<SearchField maxLength={CLUB_SEARCH_QUERY_MAX_LENGTH} aria-label={CLUB_SEARCH_TEXT.SEARCH_LABEL} placeholder={CLUB_SEARCH_TEXT.SEARCH_PLACEHOLDER} onQuerySubmit={handleQuerySubmit} />`,
  imports: ['import { SearchField } from "@/components/common/search-field/search-field"'],
  id: 'search-field',
  metadata: { nestable: true },
}
