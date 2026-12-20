// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2653-31223
// source=components/common/setting-card/setting-row.tsx
// component=SettingRow
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<SettingRow title="가입 승인" checked={joinApprovalEnabled} onCheckedChange={setJoinApprovalEnabled} />`,
  imports: ['import { SettingRow } from "@/components/common/setting-card/setting-row"'],
  id: 'setting-row',
  metadata: { nestable: true },
}
