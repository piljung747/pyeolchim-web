// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2446-2750
// source=components/common/pagination/pagination.tsx
// component=Pagination
import figma from 'figma'
const instance = figma.selectedInstance

// Figma 의 1~5 · text 는 화면이 page 와 totalPage 로 셈하는 칸이라 마지막 쪽만 옮긴다
const totalPage = instance.getString('20')

export default {
  example: figma.code`<Pagination page={page} totalPage={${totalPage}} onPageChange={onPageChange} />`,
  imports: ['import { Pagination } from "@/components/common/pagination/pagination"'],
  id: 'pagination',
  metadata: { nestable: true },
}
