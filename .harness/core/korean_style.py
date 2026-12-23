"""기계로 찾을 수 있는 번역투·AI 관용 패턴 (스펙 0113).

외부 스킬 humanize-korean(epoko77-ai/im-not-ai, MIT)에서 기획 문서에 맞는 것만 옮겼다. 기획 문서 판정기
(`plan-docs-check` 의 `문장` 주의)와 산출물 품질 판정기(`slop-check`, 스펙 0233)가 함께 쓴다. 패턴을 두 곳에
두면 한쪽이 낡으므로 여기 한 곳에만 둔다. 규칙의 본문은 `claude_docs/conventions/planning-docs.md` `## 문장` 이다.
"""

import re

STYLE_ENDINGS = r"(?:고|며|지만|면서|아서|어서|여서|해서)"
STYLE_COMMA_RX = re.compile(r"([가-힣]*%s), " % STYLE_ENDINGS)
STYLE_NOUNS = {"비고", "참고", "광고", "재고", "최고", "보고서"}     # 연결어미처럼 끝나는 명사
STYLE_RULES = (("이중 조사", re.compile(r"(?<!앞)(?:에서의|에로의|으로의|에의|으로부터의)")),
               ("번역투", re.compile(r"가지고 있|되어지|에 의해|에 대해|에 있어")),
               ("결산어", re.compile(r"결론적으로|이를 통해|요약하면|정리하자면")),
               ("분열문", re.compile(r"(?:핵심은|관건은|중요한 것은|필요한 것은) ")),
               ("`~다는 것이다` 종결", re.compile(r"다는 (?:것|뜻)이다")))
STYLE_QUOTE_RX = re.compile(r"`[^`]*`|\"[^\"]*\"|“[^”]*”|'[^'\n]*'|‘[^’]*’")
