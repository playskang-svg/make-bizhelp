(() => {
  const root = document.createElement('div');
  root.className = 'make-chat';
  root.innerHTML = `
    <button class="make-chat-launch" type="button" aria-expanded="false" aria-controls="make-chat-panel" aria-label="24시간 AI 상담 열기">
      <span class="make-chat-icon" aria-hidden="true">✦</span>
      <span>24시간 AI 상담</span>
    </button>
    <div class="make-chat-panel" id="make-chat-panel" role="dialog" aria-label="비즈헬프 메이크 AI 상담" hidden>
<<<<<<< HEAD
      <div class="make-chat-head"><div><strong>비즈헬프 AI 상담</strong><small class="make-chat-status">연결 확인 중</small></div><a class="make-chat-human" href="/?service=chatbot#apply">무료 진단 ↗</a><button class="make-chat-close" type="button" aria-label="상담창 닫기">×</button></div>
      <div class="make-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
      <form class="make-chat-form"><div class="make-chat-input-row"><label class="make-chat-sr-only" for="make-chat-input">상담 질문</label><textarea id="make-chat-input" rows="1" maxlength="600" placeholder="궁금한 점을 입력하세요" required></textarea><button class="make-chat-send" type="submit" aria-label="질문 보내기" disabled>↑</button></div><div class="make-chat-privacy"><label class="make-chat-consent"><input type="checkbox" required><span>AI 답변을 위한 Anthropic 전송에 동의</span></label><a href="/privacy" aria-label="AI 상담 개인정보 처리 안내">안내</a></div><p class="make-chat-hint">개인정보·기밀정보는 입력하지 마세요.</p></form>
=======
      <div class="make-chat-head">
        <div>
          <strong>비즈헬프 메이크 AI 상담</strong>
          <small class="make-chat-status">연결 확인 중</small>
        </div>
        <button class="make-chat-close" type="button" aria-label="상담창 닫기">×</button>
      </div>

      <!-- 1단계: 고객 정보(성함/연락처/이메일) 입력 화면 -->
      <div class="make-chat-lead-screen" id="make-chat-lead-screen">
        <p class="make-chat-lead-title">24시간 AI 맞춤 상담 시작</p>
        <p class="make-chat-lead-desc">성함, 연락처, 이메일을 남겨주시면 귀사 상황에 맞춘 자동화 진단 및 AI 상담이 즉시 시작됩니다.</p>
        <form class="make-chat-lead-form" id="make-chat-lead-form">
          <div class="make-chat-field">
            <label for="make-chat-name">성함 / 담당자명 <span style="color:#00d9ff">*</span></label>
            <input type="text" id="make-chat-name" placeholder="예: 홍길동 대표 / 담당자" maxlength="30" required autocomplete="name">
          </div>
          <div class="make-chat-field">
            <label for="make-chat-phone">연락처 <span style="color:#00d9ff">*</span></label>
            <input type="tel" id="make-chat-phone" placeholder="예: 010-1234-5678" maxlength="20" required autocomplete="tel">
          </div>
          <div class="make-chat-field">
            <label for="make-chat-email">이메일 <span style="color:#00d9ff">*</span></label>
            <input type="email" id="make-chat-email" placeholder="예: contact@company.com" maxlength="60" required autocomplete="email">
          </div>
          <label class="make-chat-consent">
            <input type="checkbox" id="make-chat-agree" checked required>
            <span>상담 진행 및 원활한 후속 안내를 위한 개인정보 수집·이용에 동의합니다. (필수)</span>
          </label>
          <div class="make-chat-lead-error" id="make-chat-lead-error" hidden></div>
          <button type="submit" class="make-chat-lead-submit">챗봇 상담 시작하기 →</button>
          <div class="make-chat-links" style="margin-top:12px">
            <a href="/privacy" target="_blank" rel="noopener">개인정보처리방침</a>
            <a href="/?service=general#apply">무료 진단 신청 안내 →</a>
          </div>
        </form>
      </div>

      <!-- 2단계: 실시간 챗봇 상담 화면 -->
      <div class="make-chat-chat-screen" id="make-chat-chat-screen" hidden>
        <div class="make-chat-user-bar">
          <span>👤 <strong id="make-chat-user-display"></strong>님 맞춤 상담 중</span>
          <button type="button" class="make-chat-reset-user" title="고객 정보 변경">정보 변경</button>
        </div>
        <div class="make-chat-messages" role="log" aria-live="polite" aria-relevant="additions text"></div>
        <div class="make-chat-suggestions" aria-label="빠른 질문">
          <button type="button" data-question="제 웹사이트에 24시간 AI 상담봇을 설치하려면 무엇을 준비해야 하나요?">AI 상담봇 설치</button>
          <button type="button" data-question="전표·엑셀 정리와 AI 화물배차 스케줄링은 단계적으로 어떻게 구축하나요?">물류·AI 배차</button>
          <button type="button" data-question="설치·수리, 영업·고객관리 자동화는 어떻게 시작하나요?">업종별 자동화</button>
          <button type="button" data-question="무료 진단과 구축 절차를 알려주세요.">진단·구축 절차</button>
        </div>
        <form class="make-chat-form">
          <div class="make-chat-input-row">
            <label class="make-chat-sr-only" for="make-chat-input">상담 질문</label>
            <textarea id="make-chat-input" rows="2" maxlength="600" placeholder="반복되는 업무나 궁금한 점을 입력하세요" required></textarea>
            <button class="make-chat-send" type="submit" disabled>전송</button>
          </div>
          <div class="make-chat-links">
            <a href="/privacy" target="_blank" rel="noopener">개인정보처리방침</a>
            <a href="/?service=general#apply">무료 진단 신청 →</a>
          </div>
        </form>
      </div>
>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
    </div>`;
  document.body.append(root);

  const launcher = root.querySelector('.make-chat-launch');
  const panel = root.querySelector('.make-chat-panel');
  const close = root.querySelector('.make-chat-close');
  const status = root.querySelector('.make-chat-status');

  // 1단계 리드 요소
  const leadScreen = root.querySelector('#make-chat-lead-screen');
  const leadForm = root.querySelector('#make-chat-lead-form');
  const inputName = root.querySelector('#make-chat-name');
  const inputPhone = root.querySelector('#make-chat-phone');
  const inputEmail = root.querySelector('#make-chat-email');
  const inputAgree = root.querySelector('#make-chat-agree');
  const leadError = root.querySelector('#make-chat-lead-error');

  // 2단계 채팅 요소
  const chatScreen = root.querySelector('#make-chat-chat-screen');
  const userDisplay = root.querySelector('#make-chat-user-display');
  const resetUserBtn = root.querySelector('.make-chat-reset-user');
  const log = root.querySelector('.make-chat-messages');
<<<<<<< HEAD
  const form = root.querySelector('.make-chat-form');
  const input = root.querySelector('textarea');
  const consent = root.querySelector('.make-chat-consent input');
  const send = root.querySelector('.make-chat-send');
=======
  const suggestions = root.querySelector('.make-chat-suggestions');
  const chatForm = root.querySelector('.make-chat-form');
  const chatInput = root.querySelector('#make-chat-input');
  const sendBtn = root.querySelector('.make-chat-send');

>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
  const history = [];
  let available = false;
  let busy = false;
  let customer = null;

  // 세션 스토리지에서 고객 정보 복원
  try {
    const saved = sessionStorage.getItem('make_chat_customer');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.name && parsed?.phone && parsed?.email) {
        customer = parsed;
      }
    }
  } catch {}

  function updateViewMode() {
    if (customer) {
      leadScreen.hidden = true;
      chatScreen.hidden = false;
      userDisplay.textContent = customer.name;
      if (log.children.length === 0) {
        addMessage('assistant', `안녕하세요, ${customer.name}님! 비즈헬프 메이크 AI 상담 도우미입니다. 남겨주신 연락처(${customer.phone})와 이메일(${customer.email})을 바탕으로 귀사에 꼭 맞는 자동화 방안을 안내해 드리겠습니다. 현재 어떤 업무의 자동화가 가장 궁금하신가요?`);
      }
    } else {
      leadScreen.hidden = false;
      chatScreen.hidden = true;
    }
  }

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
<<<<<<< HEAD
      fitViewport();
      close.focus({ preventScroll: true });
      requestAnimationFrame(() => { log.scrollTop = history.length ? log.scrollHeight : 0; });
    } else {
      input.blur();
      launcher.focus({ preventScroll: true });
=======
      if (!customer) {
        inputName.focus();
      } else if (available && !busy) {
        chatInput.focus();
      } else {
        close.focus();
      }
    } else {
      launcher.focus();
>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
    }
  }

  function setBusy(value) {
    busy = value;
<<<<<<< HEAD
    input.disabled = value || !available;
    send.disabled = value || !available;
    send.textContent = value ? '…' : '↑';
    send.setAttribute('aria-label', value ? '답변 준비 중' : '질문 보내기');
    log.setAttribute('aria-busy', String(value));
    status.textContent = value ? '답변을 준비하고 있어요' : available ? '24시간 서비스 안내' : '연결 준비 중';
=======
    chatInput.disabled = value || !available;
    sendBtn.disabled = value || !available;
    suggestions.querySelectorAll('button').forEach(button => { button.disabled = value || !available; });
    sendBtn.textContent = value ? '답변 중…' : '전송';
    status.textContent = value ? '답변을 준비하고 있습니다' : available ? '24시간 AI 상담 가능' : '상담 연결 준비 중';
>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
  }

  // 리드 폼 제출 핸들러 (성함/이메일/연락처 등록)
  leadForm.addEventListener('submit', event => {
    event.preventDefault();
    leadError.hidden = true;
    leadError.textContent = '';

    const name = inputName.value.trim();
    const phone = inputPhone.value.trim();
    const email = inputEmail.value.trim();

    if (!name || name.length < 2) {
      leadError.textContent = '성함 또는 담당자명을 2자 이상 입력해 주세요.';
      leadError.hidden = false;
      inputName.focus();
      return;
    }

    const phoneClean = phone.replace(/[^\d-]/g, '');
    if (!phoneClean || phoneClean.replace(/-/g, '').length < 8) {
      leadError.textContent = '올바른 연락처(전화번호)를 입력해 주세요.';
      leadError.hidden = false;
      inputPhone.focus();
      return;
    }

    if (!email || !email.includes('@') || !email.includes('.')) {
      leadError.textContent = '올바른 이메일 주소를 입력해 주세요.';
      leadError.hidden = false;
      inputEmail.focus();
      return;
    }

    if (!inputAgree.checked) {
      leadError.textContent = '개인정보 수집·이용 동의에 체크해 주세요.';
      leadError.hidden = false;
      inputAgree.focus();
      return;
    }

    customer = { name, phone: phoneClean, email };
    try {
      sessionStorage.setItem('make_chat_customer', JSON.stringify(customer));
    } catch {}

    updateViewMode();
    setBusy(false);
    chatInput.focus();
  });

  // 고객 정보 변경 버튼
  resetUserBtn.addEventListener('click', () => {
    if (confirm('고객 정보를 변경하시겠습니까? 현재 대화는 초기화됩니다.')) {
      try {
        sessionStorage.removeItem('make_chat_customer');
      } catch {}
      customer = null;
      log.innerHTML = '';
      history.length = 0;
      updateViewMode();
      inputName.focus();
    }
  });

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

  chatInput.addEventListener('keydown', event => {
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
    question = question.trim();
    if (!question || question.length > 600) return;
    root.classList.add('has-conversation');
    addMessage('user', question);
<<<<<<< HEAD
    input.value = '';
    input.style.height = '38px';
=======
    chatInput.value = '';
    suggestions.hidden = true;
>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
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
<<<<<<< HEAD
    }
  }

  form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
  addMessage('assistant', '안녕하세요! 비즈헬프 AI입니다.\nAI 상담봇 설치나 업무자동화, 무엇이 궁금하세요?');
=======
      chatInput.focus();
    }
  }

  chatForm.addEventListener('submit', event => { event.preventDefault(); submit(chatInput.value); });
  suggestions.addEventListener('click', event => {
    const button = event.target.closest('button[data-question]');
    if (button) submit(button.dataset.question);
  });

  updateViewMode();

>>>>>>> 4bc29de (feat(chat): add lead collection step (name, email, phone) before starting AI consultation and Workers AI failover)
  fetch('/api/chat/status', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      available = Boolean(data?.available);
      setBusy(false);
      if (!available) addMessage('notice', 'AI 상담 연결을 준비 중입니다. 무료 진단 신청이나 전화 문의를 이용해 주세요.');
    })
    .catch(() => { setBusy(false); addMessage('notice', '연결을 확인하지 못했습니다. 무료 진단 신청을 이용해 주세요.'); });
})();
