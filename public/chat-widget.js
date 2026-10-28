(() => {
  const root = document.createElement('div');
  root.className = 'make-chat';
  root.innerHTML = `
    <button class="make-chat-launch" type="button" aria-expanded="false" aria-controls="make-chat-panel" aria-label="실시간 문의하기 열기"><span class="make-chat-icon" aria-hidden="true">문의</span><span>실시간 문의하기</span></button>
    <div class="make-chat-panel" id="make-chat-panel" role="dialog" aria-label="On비즈헬프 실시간 문의" hidden>
      <div class="make-chat-head">
        <div>
          <strong id="make-chat-header-title">실시간 문의하기</strong>
          <small class="make-chat-status">연결 확인 중</small>
        </div>
        <a class="make-chat-human" href="/?service=chatbot#apply">상담신청 ↗</a>
        <button class="make-chat-close" type="button" aria-label="상담창 닫기">×</button>
      </div>

      <!-- 리드 입력 단계 (성함/연락처/이메일) -->
      <form class="make-chat-lead" id="make-chat-lead-form">
        <p class="make-chat-lead-desc">기본 정보를 입력하시면 저희 AI 직원과 바로 상담하실 수 있습니다.</p>
        <div class="make-chat-lead-fields">
          <div class="make-chat-lead-row"><input type="text" id="make-chat-lead-name" placeholder="성함 / 담당자명" maxlength="30" required autocomplete="name"></div>
          <div class="make-chat-lead-row"><input type="tel" id="make-chat-lead-phone" placeholder="연락처 (예: 010-1234-5678)" maxlength="20" required autocomplete="tel"></div>
          <div class="make-chat-lead-row"><input type="email" id="make-chat-lead-email" placeholder="이메일 주소" maxlength="60" required autocomplete="email"></div>
        </div>
        <p class="make-chat-lead-error" id="make-chat-lead-error" hidden></p>
        <button class="make-chat-lead-submit" type="submit">실시간 문의 시작하기 →</button>
      </form>

      <!-- 대화 창 -->
      <div class="make-chat-body" id="make-chat-body" hidden>
        <div class="make-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
        <form class="make-chat-form">
          <div class="make-chat-input-row">
            <label class="make-chat-sr-only" for="make-chat-input">상담 질문</label>
            <textarea id="make-chat-input" rows="1" maxlength="600" placeholder="궁금한 점을 입력하세요" required></textarea>
            <button class="make-chat-send" type="submit" aria-label="질문 보내기" disabled>↑</button>
          </div>
          <div class="make-chat-privacy">
            <label class="make-chat-consent"><input type="checkbox" checked required><span>자동 상담 답변을 위한 전송 동의</span></label>
            <a href="/privacy" aria-label="자동 상담 개인정보 처리 안내">안내</a>
          </div>
          <p class="make-chat-hint">계약서 등 민감한 기밀 자료는 입력하지 마세요.</p>
        </form>
      </div>
    </div>`;
  document.body.append(root);

  const launcher = root.querySelector('.make-chat-launch');
  const panel = root.querySelector('.make-chat-panel');
  const close = root.querySelector('.make-chat-close');
  const status = root.querySelector('.make-chat-status');
  const title = root.querySelector('#make-chat-header-title');

  const leadForm = root.querySelector('#make-chat-lead-form');
  const leadName = root.querySelector('#make-chat-lead-name');
  const leadPhone = root.querySelector('#make-chat-lead-phone');
  const leadEmail = root.querySelector('#make-chat-lead-email');
  const leadError = root.querySelector('#make-chat-lead-error');

  const chatBody = root.querySelector('#make-chat-body');
  const log = root.querySelector('.make-chat-messages');
  const chatForm = root.querySelector('.make-chat-form');
  const input = root.querySelector('textarea');
  const consent = root.querySelector('.make-chat-consent input');
  const send = root.querySelector('.make-chat-send');

  const history = [];
  let available = false;
  let busy = false;
  let customer = null;

  try {
    const saved = sessionStorage.getItem('make_chat_customer');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.name && parsed?.phone && parsed?.email) customer = parsed;
    }
  } catch {}

  function fitViewport() {
    const viewport = window.visualViewport;
    root.style.setProperty('--chat-visible-height', `${viewport?.height || window.innerHeight}px`);
    root.style.setProperty('--chat-keyboard-offset', `${viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0}px`);
  }
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  window.addEventListener('resize', fitViewport);
  fitViewport();

  function updateScreen() {
    if (customer) {
      leadForm.hidden = true;
      chatBody.hidden = false;
      title.textContent = `${customer.name}님 실시간 문의`;
      if (log.children.length === 0) {
        addMessage('assistant', `안녕하세요, ${customer.name}님! 비즈헬프 자동 상담입니다.\n어떤 업무의 자동화나 24시간 상담봇 설치가 궁금하신가요?`);
      }
    } else {
      leadForm.hidden = false;
      chatBody.hidden = true;
      title.textContent = '실시간 문의하기';
    }
  }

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
    launcher.setAttribute('aria-label', open ? '실시간 문의하기 닫기' : '실시간 문의하기 열기');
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

  // 1단계 리드 폼 제출 핸들러
  leadForm.addEventListener('submit', event => {
    event.preventDefault();
    leadError.hidden = true;
    leadError.textContent = '';

    const name = leadName.value.trim();
    const phone = leadPhone.value.trim();
    const email = leadEmail.value.trim();

    if (!name || name.length < 2) {
      leadError.textContent = '성함 또는 담당자명을 입력해 주세요.';
      leadError.hidden = false;
      leadName.focus();
      return;
    }

    const phoneClean = phone.replace(/[^\d-]/g, '');
    if (!phoneClean || phoneClean.replace(/-/g, '').length < 8) {
      leadError.textContent = '연락처를 올바르게 입력해 주세요.';
      leadError.hidden = false;
      leadPhone.focus();
      return;
    }

    if (!email || !email.includes('@') || !email.includes('.')) {
      leadError.textContent = '이메일 주소를 올바르게 입력해 주세요.';
      leadError.hidden = false;
      leadEmail.focus();
      return;
    }

    customer = { name, phone: phoneClean, email };
    try {
      sessionStorage.setItem('make_chat_customer', JSON.stringify(customer));
    } catch {}

    root.classList.add('has-conversation');
    updateScreen();
    setBusy(false);
    input.focus();
    if (input.value.trim()) submit(input.value);
  });

  launcher.addEventListener('click', () => setOpen(panel.hidden));
  document.querySelectorAll('[data-open-chat]').forEach(link => {
    link.addEventListener('click', event => {
      if (!available) return;
      event.preventDefault();
      setOpen(true);
    });
  });
  // 페이지 안 문의 입력창에서 쓴 질문: 연락처를 받은 뒤(이미 받았으면 바로) 이어서 보낸다
  window.addEventListener('make-chat:ask', event => {
    input.value = String(event.detail || '').slice(0, 600);
    input.dispatchEvent(new Event('input'));
    setOpen(true);
    if (customer) submit(input.value);
    else leadName.focus();
  });
  close.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) setOpen(false); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      chatForm.requestSubmit();
    }
  });
  input.addEventListener('input', () => {
    input.style.height = '38px';
    input.style.height = `${Math.min(76, input.scrollHeight)}px`;
  });

  async function submit(question) {
    if (busy || !available || !customer) return;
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
        body: JSON.stringify({
          message: question,
          history: history.slice(-6),
          customer: {
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
          },
        }),
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok || !data.answer) {
        addMessage('notice', data.error || '답변을 받지 못했습니다. 상담신청을 이용해 주세요.');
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

  chatForm.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });

  updateScreen();

  fetch('/api/chat/status', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      available = Boolean(data?.available);
      setBusy(false);
      if (!available) addMessage('notice', '자동 상담 연결을 준비 중입니다. 상담신청이나 전화 문의를 이용해 주세요.');
    })
    .catch(() => { setBusy(false); addMessage('notice', '연결을 확인하지 못했습니다. 상담신청을 이용해 주세요.'); });
})();
