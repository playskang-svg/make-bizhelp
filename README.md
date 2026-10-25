# make.bizhelp.kr

비즈헬프 메이크 — 기업 업무자동화 구축·교육과 24시간 AI 상담봇 안내 사이트.

## 배포 및 실행

- 독립 Cloudflare Worker와 `public/` 정적 사이트로 배포된다.
- GitHub 원본은 비공개 저장소 `playskang-svg/make-bizhelp`의 `main` 브랜치다.
- 배포: `npx wrangler deploy`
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
