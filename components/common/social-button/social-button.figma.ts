// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2463-2909
// source=components/common/social-button/social-button.tsx
// component=SocialButton
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<SocialButton variant="kakao" onClick={onKakaoShare}><KakaoSymbolIcon />{label}</SocialButton>`,
  imports: ['import { SocialButton } from "@/components/common/social-button/social-button"'],
  id: 'social-button',
  metadata: { nestable: true },
}
