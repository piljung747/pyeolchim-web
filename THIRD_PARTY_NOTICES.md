# 제3자 라이선스 고지

이 웹 앱의 배포 번들에 포함되는 제3자 라이브러리 가운데 라이선스 고지가 필요한 것을 적는다. 라이선스 원문은 `public/licenses/` 에 두고, 서비스가 `/licenses/` 주소로 함께 내려준다.

| 라이브러리 | 버전 | 라이선스 | 출처 | 원문 | 쓰는 자리 |
|---|---|---|---|---|---|
| heic-to | 1.6.7 | LGPL-3.0 | https://github.com/hoppergee/heic-to | `public/licenses/heic-to.LICENSE.txt` | 모임 이미지 올리기에서 HEIC 사진을 고를 때만 따로 불러오는 디코더(ADR 0119) |
| tus-js-client | 4.3.1 | MIT | https://github.com/tus/tus-js-client | `public/licenses/tus-js-client.LICENSE.txt` | 이미지 업로드 클라이언트(ADR 0119) |

- heic-to 는 수정하지 않고 npm 배포본을 그대로 쓴다. 이 라이브러리는 별도 청크로 나뉘어, HEIC 를 고를 때만 불러온다. 그래서 사용자가 그 청크만 다른 판으로 바꿔 끼울 수 있다.
- 화면에서 보이는 오픈소스 고지는 약관·정책 화면(`/terms`) 맨 아래 '오픈소스 라이선스' 에 있다(2026-12-21 요청자 결정, 스펙 0028). 그 목록은 `app/terms/constants.ts` 의 `OPEN_SOURCE_LICENSE_LIST` 이고 각 항목에서 원문을 열 수 있다. 라이브러리나 버전이 바뀌면 위 표와 함께 고친다.
- 배포 전 법무 확인은 이 문서와 별도로 한다. LGPL-3.0 은 GPL-3.0 의 글을 끌어다 쓰는데 heic-to 배포본에는 GPL-3.0 원문이 없다. 함께 내려줘야 하는지 그때 확인한다.
