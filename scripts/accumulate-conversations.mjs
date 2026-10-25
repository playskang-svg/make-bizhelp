#!/usr/bin/env node

/**
 * 대화 기록 마크다운 누적 및 챗봇 지식베이스 동기화 스크립트
 * 사용법:
 *   node scripts/accumulate-conversations.mjs --sync
 *   node scripts/accumulate-conversations.mjs --name "김대표" --phone "010-1111-2222" --email "kim@test.com" --q "질문" --a "답변"
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const knowledgeMdPath = path.join(rootDir, 'chat', 'knowledge.md');
const knowledgeJsPath = path.join(rootDir, 'chat', 'knowledge.js');
const logMdPath = path.join(rootDir, 'chat', 'conversations-log.md');

function syncKnowledgeMdToJs() {
  if (!fs.existsSync(knowledgeMdPath)) {
    console.error('knowledge.md 파일을 찾을 수 없습니다.');
    return;
  }
  const content = fs.readFileSync(knowledgeMdPath, 'utf-8');
  // 템플릿 리터럴 내 백틱과 $ 이스케이프
  const escaped = content.replace(/`/g, '\\`').replace(/\$/g, '\\$');
  const jsContent = `/**
 * 비즈헬프 메이크 & 애드블스 사업 지식베이스 (자동 생성됨)
 * 원본: chat/knowledge.md
 * 동기화 일시: ${new Date().toISOString()}
 */

export const BUSINESS_KNOWLEDGE = \`
${escaped}
\`;
`;
  fs.writeFileSync(knowledgeJsPath, jsContent, 'utf-8');
  console.log('✅ chat/knowledge.md -> chat/knowledge.js 동기화 완료!');
}

function appendConversation(name, phone, email, question, answer) {
  const timestamp = new Date().toISOString();
  const entry = `
## [${timestamp.slice(0, 10)}] 대화 기록 누적
- **일시**: ${timestamp}
- **고객 정보**:
  - 고객/담당자명: ${name || '미기재'}
  - 연락처: ${phone || '미기재'}
  - 이메일: ${email || '미기재'}
- **고객 문의**: "${question}"
- **AI 챗봇 답변**: "${answer}"

---
`;
  fs.appendFileSync(logMdPath, entry, 'utf-8');
  console.log(`✅ 대화 기록이 ${logMdPath} 에 누적 저장되었습니다.`);
}

const args = process.argv.slice(2);
if (args.includes('--sync')) {
  syncKnowledgeMdToJs();
} else {
  // 인자 파싱
  const getArg = (flag) => {
    const idx = args.indexOf(flag);
    return idx !== -1 && args[idx + 1] ? args[idx + 1] : '';
  };
  const name = getArg('--name');
  const phone = getArg('--phone');
  const email = getArg('--email');
  const question = getArg('--q');
  const answer = getArg('--a');

  if (question && answer) {
    appendConversation(name, phone, email, question, answer);
    syncKnowledgeMdToJs();
  } else {
    // 기본은 sync 실행
    syncKnowledgeMdToJs();
  }
}
