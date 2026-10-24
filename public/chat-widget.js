(() => {
  const root = document.createElement('div');
  root.className = 'make-chat';
  root.innerHTML = `
    <button class="make-chat-launch" type="button" aria-expanded="false" aria-controls="make-chat-panel" aria-label="24시간 AI 상담 열기"><span class="make-chat-icon" aria-hidden="true">✦</span><span>24시간 AI 상담</span></button>
    <div class="make-chat-panel" id="make-chat-panel" role="dialog" aria-label="비즈헬프 메이크 AI 상담" hidden>
      <div class="make-chat-head"><div><strong>비즈헬프 메이크 AI 상담</strong><small class="make-chat-status">연결 확인 중</small></div><button class="make-chat-close" type="button" aria-label="상담창 닫기">×</button></div>
      <div class="make-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <div class="make-chat-suggestions" aria-label="빠른 질문"><button type="button" data-question="제 웹사이트에 24시간 AI 상담봇을 설치하려면 무엇을 준비해야 하나요?">AI 상담봇 설치</button><button type="button" data-question="견적과 발주 업무를 자동화하려면 어떻게 시작하나요?">견적·발주</button><button type="button" data-question="물류, 설치·수리, 영업·고객관리 자동화는 어떻게 시작하나요?">업종별 자동화</button><button type="button" data-question="무료 진단과 구축 절차를 알려주세요.">진단·구축 절차</button></div>
      <form class="make-chat-form"><div class="make-chat-input-row"><label class="make-chat-sr-only" for="make-chat-input">상담 질문</label><textarea id="make-chat-input" rows="2" maxlength="600" placeholder="반복되는 업무를 알려주세요" required></textarea><button class="make-chat-send" type="submit" disabled>전송</button></div><label class="make-chat-consent"><input type="checkbox" required><span>AI 답변을 위해 입력한 내용이 Anthropic에 전달되는 것에 동의합니다. 개인정보·기밀정보는 입력하지 마세요.</span></label><div class="make-chat-links"><a href="/privacy">개인정보처리방침</a><a href="/?service=general#apply">무료 진단 신청 →</a></div></form>
    </div>`;
  document.body.append(root);

  const launcher = root.querySelector('.make-chat-launch');
  const panel = root.querySelector('.make-chat-panel');
  const close = root.querySelector('.make-chat-close');
  const status = root.querySelector('.make-chat-status');
  const log = root.querySelector('.make-chat-messages');
  const suggestions = root.querySelector('.make-chat-suggestions');
  const form = root.querySelector('.make-chat-form');
  const input = root.querySelector('textarea');
  const consent = root.querySelector('.make-chat-consent input');
  const send = root.querySelector('.make-chat-send');
  const history = [];
  let available = false;
  let busy = false;

  function addMessage(role, text) {
    const node = document.createElement('div');
    node.className = `make-chat-message ${role}`;
    node.textContent = text;
    log.append(node);
    log.scrollTop = log.scrollHeight;
  }

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute('aria-expanded', String(open));
    launcher.setAttribute('aria-label', open ? '24시간 AI 상담 닫기' : '24시간 AI 상담 열기');
    if (open) (available && !busy ? input : close).focus(); else launcher.focus();
  }

  function setBusy(value) {
    busy = value;
    input.disabled = value || !available;
    send.disabled = value || !available;
    suggestions.querySelectorAll('button').forEach(button => { button.disabled = value || !available; });
    send.textContent = value ? '답변 중…' : '전송';
    status.textContent = value ? '답변을 준비하고 있습니다' : available ? '24시간 AI 상담 가능' : '상담 연결 준비 중';
  }

  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document.querySelectorAll('[data-open-chat]').forEach(link => {
    link.addEventListener('click', event => {
      if (!available) return;
      event.preventDefault();
      setOpen(true);
    });
  });
  close.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) setOpen(false); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  async function submit(question) {
    if (busy || !available) return;
    if (!consent.checked) { consent.focus(); return; }
    question = question.trim();
    if (!question || question.length > 600) return;
    addMessage('user', question);
    input.value = '';
    suggestions.hidden = true;
    setBusy(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 24_000);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: question, history: history.slice(-6) }),
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || !data.answer) {
        addMessage('notice', data.error || '답변을 받지 못했습니다. 무료 진단 신청을 이용해 주세요.');
      } else {
        addMessage('assistant', data.answer);
        history.push({ role: 'user', content: question }, { role: 'assistant', content: data.answer });
      }
    } catch {
      addMessage('notice', '연결이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      clearTimeout(timeout);
      setBusy(false);
      input.focus();
    }
  }

  form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
  suggestions.addEventListener('click', event => {
    const button = event.target.closest('button[data-question]');
    if (button) submit(button.dataset.question);
  });
  addMessage('assistant', '안녕하세요. 비즈헬프 메이크 AI 상담 도우미입니다. 어떤 업무를 반복하고 계신가요? 현재 쓰는 도구나 가장 번거로운 단계부터 알려주시면 시작 방법을 안내하겠습니다.');
  fetch('/api/chat/status', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      available = Boolean(data?.available);
      setBusy(false);
      if (!available) addMessage('notice', 'AI 상담 연결을 준비 중입니다. 무료 진단 신청이나 전화 문의를 이용해 주세요.');
    })
    .catch(() => { setBusy(false); addMessage('notice', '연결을 확인하지 못했습니다. 무료 진단 신청을 이용해 주세요.'); });
})();
