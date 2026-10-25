(() => {
  const root = document.createElement('div');
  root.className = 'make-chat';
  root.innerHTML = `
    <button class="make-chat-launch" type="button" aria-expanded="false" aria-controls="make-chat-panel" aria-label="24시간 AI 상담 열기"><span class="make-chat-icon" aria-hidden="true">✦</span><span>24시간 AI 상담</span></button>
    <div class="make-chat-panel" id="make-chat-panel" role="dialog" aria-label="비즈헬프 메이크 AI 상담" hidden>
      <div class="make-chat-head"><div><strong>비즈헬프 AI 상담</strong><small class="make-chat-status">연결 확인 중</small></div><a class="make-chat-human" href="/?service=chatbot#apply">무료 진단 ↗</a><button class="make-chat-close" type="button" aria-label="상담창 닫기">×</button></div>
      <div class="make-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <form class="make-chat-form"><div class="make-chat-input-row"><label class="make-chat-sr-only" for="make-chat-input">상담 질문</label><textarea id="make-chat-input" rows="1" maxlength="600" placeholder="궁금한 점을 입력하세요" required></textarea><button class="make-chat-send" type="submit" aria-label="질문 보내기" disabled>↑</button></div><div class="make-chat-privacy"><label class="make-chat-consent"><input type="checkbox" required><span>AI 답변을 위한 Anthropic 전송에 동의</span></label><a href="/privacy" aria-label="AI 상담 개인정보 처리 안내">안내</a></div><p class="make-chat-hint">개인정보·기밀정보는 입력하지 마세요.</p></form>
    </div>`;
  document.body.append(root);

  const launcher = root.querySelector('.make-chat-launch');
  const panel = root.querySelector('.make-chat-panel');
  const close = root.querySelector('.make-chat-close');
  const status = root.querySelector('.make-chat-status');
  const log = root.querySelector('.make-chat-messages');
  const form = root.querySelector('.make-chat-form');
  const input = root.querySelector('textarea');
  const consent = root.querySelector('.make-chat-consent input');
  const send = root.querySelector('.make-chat-send');
  const history = [];
  let available = false;
  let busy = false;

  function fitViewport() {
    const viewport = window.visualViewport;
    root.style.setProperty('--chat-visible-height', `${viewport?.height || window.innerHeight}px`);
    root.style.setProperty('--chat-keyboard-offset', `${viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0}px`);
  }
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  window.addEventListener('resize', fitViewport);
  fitViewport();

  function addMessage(role, text) {
    const node = document.createElement('div');
    node.className = `make-chat-message ${role}`;
    node.textContent = text;
    log.append(node);
    log.scrollTop = log.scrollHeight;
  }

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle('is-open', open);
    launcher.setAttribute('aria-expanded', String(open));
    launcher.setAttribute('aria-label', open ? '24시간 AI 상담 닫기' : '24시간 AI 상담 열기');
    if (open) {
      fitViewport();
      close.focus({ preventScroll: true });
      requestAnimationFrame(() => { log.scrollTop = history.length ? log.scrollHeight : 0; });
    } else {
      input.blur();
      launcher.focus({ preventScroll: true });
    }
  }

  function setBusy(value) {
    busy = value;
    input.disabled = value || !available;
    send.disabled = value || !available;
    send.textContent = value ? '…' : '↑';
    send.setAttribute('aria-label', value ? '답변 준비 중' : '질문 보내기');
    log.setAttribute('aria-busy', String(value));
    status.textContent = value ? '답변을 준비하고 있어요' : available ? '24시간 서비스 안내' : '연결 준비 중';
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
  input.addEventListener('input', () => {
    input.style.height = '38px';
    input.style.height = `${Math.min(76, input.scrollHeight)}px`;
  });

  async function submit(question) {
    if (busy || !available) return;
    if (!consent.checked) { consent.focus(); return; }
    question = question.trim();
    if (!question || question.length > 600) return;
    root.classList.add('has-conversation');
    addMessage('user', question);
    input.value = '';
    input.style.height = '38px';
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
    }
  }

  form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
  addMessage('assistant', '안녕하세요! 비즈헬프 AI입니다.\nAI 상담봇 설치나 업무자동화, 무엇이 궁금하세요?');
  fetch('/api/chat/status', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      available = Boolean(data?.available);
      setBusy(false);
      if (!available) addMessage('notice', 'AI 상담 연결을 준비 중입니다. 무료 진단 신청이나 전화 문의를 이용해 주세요.');
    })
    .catch(() => { setBusy(false); addMessage('notice', '연결을 확인하지 못했습니다. 무료 진단 신청을 이용해 주세요.'); });
})();
