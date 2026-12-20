// url=https://www.figma.com/design/nZVSgslOQXjK0tnqf5icgQ/-%EA%B8%B0%ED%9A%8D--%ED%8E%BC%EC%B9%A8-v0.1--1-?node-id=2495-9626
// source=components/common/image-option/image-option.tsx
// component=ImageOption
import figma from 'figma'
// 디자인 명세에 Figma 컴포넌트 속성 표가 없어 속성 ↔ props 대응 없이 쓰는 모양만 적는다

export default {
  example: figma.code`<ImageOption value="1" src={DEFAULT_IMAGE_SRC[1].coverImage} alt="기본 1" sizes="288px" className="aspect-[24/7]" />`,
  imports: ['import { ImageOption } from "@/components/common/image-option/image-option"'],
  id: 'image-option',
  metadata: { nestable: true },
}
