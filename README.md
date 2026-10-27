# on.bizhelp.kr

비즈헬프 On — 기업 업무자동화 구축·교육과 24시간 AI 상담봇 안내 사이트.

## 배포 및 실행

- 독립 Cloudflare Worker와 `public/` 정적 사이트로 배포된다.
- GitHub 원본은 비공개 저장소 `playskang-svg/make-bizhelp`의 `main` 브랜치다.
- 배포: `main` 머지 → GitHub Actions(`.github/workflows/deploy.yml`)가 `wrangler deploy`. 즉시 재배포는 Actions → Run workflow. Secrets `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID` 필요
- 로컬 테스트: `node --test tests/worker.test.mjs`

## 대표 서비스 및 우선 분야 (2026-10-25)

- `public/automation.html`의 `#ai-chatbot`은 고객 웹사이트·랜딩페이지에 설치하는 24시간 AI 상담봇을 대표 서비스로 소개한다. 현재 메이크 사이트의 상담봇은 실제 체험용이며, 고객별 FAQ·응대 기준·상담 연결·개인정보 처리·API 비용·월 운영 범위는 진단 후 제안한다.
- `#industries`는 모든 업종의 업무 흐름을 상담하되 물류, 설치·수리, 영업활동·고객관리부터 진행 가능한 예시를 보여준다. 기존 6종 업무자동화 상품과 마케팅 자동화·교육은 유지한다.
- `/?service=chatbot#apply`, `/?service=logistics#apply`, `/?service=field-service#apply`, `/?service=sales-crm#apply`는 무료 진단 폼의 관심 업무를 미리 선택한다. 체험 버튼은 상담 연결이 가능하면 현재 사이트의 AI 상담창을 열고, 연결 전에는 진단 폼으로 이동한다.
- 물류 도식 `#logistics-flow`는 전표·엑셀 정리 → AI 화물배차 일정 초안 → 담당자 승인 → 기존 프로그램 반영 → 실행 기록·오류 알림을 단계별 구축 예시로 보여준다. PC 화면 조작은 전원·로그인·화면 상태의 영향을 받으므로 진단 후 범위를 정한다.

## 24시간 AI 상담 리드 수집 및 무중단 상담 (2026-10-25)

- AI 상담창 시작 시 고객의 성함/담당자명, 연락처, 이메일을 입력해야 챗봇 상담이 시작되도록 1단계 리드 폼을 적용했다.
- 세션 스토리지에 고객 정보를 유지하여 재방문 시 대화를 바로 이어갈 수 있으며, 정보 변경 기능을 제공한다.
- Worker(`/api/chat`)는 고객 정보를 수집해 `[CHAT_LEAD]` 로그를 기록하고, Anthropic 프롬프트에 고객 맞춤 호칭과 context를 주입한다.
- Anthropic Messages API에는 `x-api-key` 헤더를 전달하며, 403(지역 제한)/5xx 발생 시 1회 재시도 및 Cloudflare Workers AI(`@cf/meta/llama-3.1-8b-instruct`)로 무중단 페일오버를 지원한다.

## 홈 리디자인 (2026-10-27)

- `public/index.html` + `public/site.css`가 홈 전체다. 구성: 마스트헤드 사진 → 회사 유형별 비교표(`#fit`) → 대표 적용 사례 영상(`#case`, `/img/case-before-after.mp4`) → 서비스 9종 스프레드(`#services`, 각각 사진 1장 + 이런 분께/무엇을/이렇게 진행) → 진행 과정 바 → 운영 수치 → 무료 진단 폼·달력(`#apply`) → CTA 띠 → 전화번호 푸터.
- 디자인 규칙: 검정 바탕·크림슨 악센트, 세로 축 42%, 그라데이션·그림자·아이콘 카드 금지. `visual-design.css`·`visual-motion.js`는 `automation.html`만 쓴다.
- 사진 `public/img/ph-*.webp`(10장)과 사례 영상은 AI 생성 연출 이미지다. 실제 고객 사진으로 교체 시 같은 파일명으로 덮어쓰면 된다. 1600 폭 원본 + 800 폭 축소본 한 쌍.
- 폼·달력·`?service=` 선택·문자/카톡/메일 전송 로직은 이전과 같다(인라인 스크립트).

- 2026-10-27 밝은 프리미엄 리스타일: 알약 버튼·둥근 미디어(site.css), 히어로 홀로그램 AI 상담 카드(holo.css), 사진 10장은 한국인 모델·정확한 한글 간판으로 재생성(gpt-image), OG 썸네일 밝은 톤으로 교체(img/og-business.jpg).

## 모바일 다듬기 (2026-10-28)

- 900px 이하에서 히어로 순서를 바꿨다: 서비스 배지(24시간 AI 상담봇 · 업무자동화 구축) → H1 → 한 줄 설명 → 서비스 칩 4개(가로 스크롤) → 전폭 CTA → 사진+AI 상담 카드. 첫 화면에서 무슨 서비스인지 바로 보인다.
- 버튼 글자 세로 정렬: `.btn`·`.nav-toggle` 등 line-height 1.2 고정, 모바일 메뉴는 햄버거 아이콘(텍스트는 스크린리더용).
- 모바일 타이포 스케일 통일(본문 16px, h2 26~34px·행간 1.22), 섹션 여백 축소, 사진 비율 3:2·16:9로 낮춤(페이지 길이 20,081px → 16,311px).
- 진행 과정 막대는 모바일에서 숨기고 번호 타임라인(기간 배지는 `b[data-t]`)으로 대체. 운영 수치는 2×2 타일. CTA 사진 띠는 모바일에서 숨김.
- 모든 변경은 `site.css` 맨 끝 블록과 `holo.css` 모바일 미디어쿼리에 있다. 데스크톱 레이아웃은 그대로(히어로 배지만 추가).
- 2차(같은 날): 하단 전화번호를 포스터 크기(최대 9rem)에서 "전화 상담" 라벨 + 28~40px로 축소. 진단 폼 입력칸 높이 52px·테두리 1px·포커스 크림슨 링·셀렉트 화살표 통일. 홈의 AI 상담창을 페이지와 같은 밝은 톤으로 덮어씀(`site.css` 끝 `body .make-chat-*` — automation 페이지는 기존 어두운 톤), 입력 글자 16px로 올려 iOS 확대 방지. 제목 행간 1.16·굵기 750으로 조정.
