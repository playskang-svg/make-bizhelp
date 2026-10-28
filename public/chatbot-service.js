(() => {
  const buttons = document.querySelectorAll('[data-bot-case]');
  if (!buttons.length) return;
  const cases = {
    field: {
      tag: '설치·수리', title: '늦은 밤에 들어온 설치 문의',
      question: '우리 지역도 설치 가능한가요? 내일 방문할 수 있나요?',
      answer: '안내 자료에 등록된 서비스 지역과 준비 사항을 먼저 설명합니다. 원하는 작업과 방문 희망일을 정리해 담당자에게 문의하는 경로를 안내합니다.',
      before: '고객이 서비스 지역과 준비 사항을 알기 위해 업무시간까지 기다립니다.',
      after: '방문 전에 알아둘 내용을 먼저 확인하고 담당자와 구체적인 일정을 상담합니다.',
      effect: '업무시간 밖에도 기본 정보를 제공하고, 담당자는 현장 조건과 일정 확인에 집중할 수 있습니다.',
      human: '실제 방문 가능 일정과 최종 견적은 담당자가 확인합니다.',
    },
    b2b: {
      tag: '물류·B2B', title: '매번 반복되는 견적·배송 질문',
      question: '견적을 받으려면 무엇을 알려드려야 하나요?',
      answer: '취급 품목과 진행 절차를 안내하고, 견적 상담에 필요한 수량·구간·희망 일정 등 회사가 정한 항목을 설명합니다. 상세 자료는 담당자에게 전달하도록 안내합니다.',
      before: '견적을 내기 위해 어떤 정보가 필요한지 매번 같은 설명을 반복합니다.',
      after: '고객이 필요한 요청 항목을 미리 알고 담당자와 상담을 시작합니다.',
      effect: '기본 안내를 정리해 담당자의 반복 설명과 추가 확인 부담을 줄이는 데 도움을 줍니다.',
      human: '단가·납기·거래 조건과 실제 운송 가능 여부는 담당자가 확정합니다.',
    },
    education: {
      tag: '서비스·교육', title: '신청하기 전에 망설이는 고객',
      question: '초보자도 참여할 수 있나요? 무엇을 준비해야 하나요?',
      answer: '서비스 자료에 정리된 참여 대상·진행 방식·준비물을 설명하고, 추가 확인이 필요하면 상담 신청 방법을 안내합니다.',
      before: '신청 전에 생긴 작은 궁금증을 해결할 창구를 찾느라 고민합니다.',
      after: '신청 전에 필요한 정보를 확인하고 본인에게 맞는지 판단할 수 있습니다.',
      effect: '고객의 정보 탐색을 돕고, 담당자는 개별 상황에 맞는 상담에 시간을 쓸 수 있습니다.',
      human: '확정 일정·수강 가능 여부·결제·환불 등은 담당자가 확인합니다.',
    },
  };
  const dialog = document.createElement('dialog');
  dialog.className = 'bot-case-dialog';
  dialog.setAttribute('aria-labelledby', 'bot-case-title');
  dialog.innerHTML = `<div class="bot-case-sheet"><header><span>적용 시나리오 · 예시</span><button class="bot-case-close" type="button" aria-label="사례 카드 닫기">×</button></header><span class="bot-case-industry"></span><h2 id="bot-case-title"></h2><div class="bot-case-conversation"><span>이런 질문이 들어오면</span><p class="bot-case-question"></p><span>자동 상담 시스템의 역할</span><p class="bot-case-answer"></p></div><div class="bot-case-change"><div><b>도입 전</b><p class="bot-case-before"></p></div><div><b>이렇게 활용</b><p class="bot-case-after"></p></div></div><div class="bot-case-effect"><b>기대 효과</b><p></p></div><p class="bot-case-human"></p><a class="btn" href="/?service=chatbot#apply">우리 사이트 적용 상담 ↗</a><small>실제 고객 실적이나 성과 수치를 제시하는 사례가 아닙니다.</small></div>`;
  document.body.append(dialog);
  buttons.forEach(button => button.addEventListener('click', () => {
    const data = cases[button.dataset.botCase];
    if (!data) return;
    const fields = { '.bot-case-industry': data.tag, '#bot-case-title': data.title, '.bot-case-question': data.question, '.bot-case-answer': data.answer, '.bot-case-before': data.before, '.bot-case-after': data.after, '.bot-case-effect p': data.effect, '.bot-case-human': data.human };
    Object.entries(fields).forEach(([selector, text]) => { dialog.querySelector(selector).textContent = text; });
    dialog.showModal();
    document.documentElement.classList.add('case-open');
    dialog.scrollTop = 0;
    dialog.querySelector('.bot-case-close').focus({ preventScroll: true });
  }));
  dialog.querySelector('.bot-case-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('case-open'));
})();
