(function () {
  // 상단 메뉴 열기/닫기 (홈과 같은 동작)
  var navButton = document.getElementById('nav-toggle'), nav = document.getElementById('main-nav');
  if (navButton && nav) {
    navButton.onclick = function () { var open = nav.classList.toggle('open'); navButton.setAttribute('aria-expanded', String(open)); navButton.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기'); };
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); navButton.setAttribute('aria-expanded', 'false'); }); });
  }

  function toast(t) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }
  function copy(url) {
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
      function () { toast('링크를 복사했습니다'); },
      function () { prompt('아래 링크를 복사해 주세요', url); });
  }

  // 공유
  var url = location.origin + location.pathname, title = document.title;
  var u = encodeURIComponent(url), t = encodeURIComponent(title);
  var targets = {
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
    x: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t,
    naver: 'https://share.naver.com/web/shareView?url=' + u + '&title=' + t,
    threads: 'https://www.threads.net/intent/post?text=' + encodeURIComponent(title + ' ' + url)
  };
  document.querySelectorAll('[data-share] button').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.dataset.s;
      if (targets[s]) return window.open(targets[s], '_blank', 'noopener,width=620,height=640');
      // 카카오톡은 SDK 앱 키가 없어 기기 공유창(모바일) → 링크 복사(PC) 순으로 처리
      if ((s === 'native' || s === 'kakao') && navigator.share) return navigator.share({ title: title, url: url }).catch(function () {});
      copy(url);
      if (s === 'kakao') toast('링크를 복사했습니다. 카카오톡에 붙여넣어 주세요');
    });
  });

  // 목록 필터
  var cards = document.querySelectorAll('#cards .card');
  if (cards.length) {
    var f = { c: new URLSearchParams(location.search).get('c') || '', s: '' };
    var apply = function () {
      var n = 0;
      cards.forEach(function (c) {
        var show = (!f.c || c.dataset.c === f.c) && (!f.s || c.dataset.s === f.s);
        c.hidden = !show; if (show) n++;
      });
      document.querySelector('.empty').hidden = n > 0;
      document.querySelectorAll('[data-f]').forEach(function (b) {
        var kv = b.dataset.f.split(':');
        b.setAttribute('aria-pressed', String(f[kv[0]] === kv[1]));
      });
    };
    document.querySelectorAll('[data-f]').forEach(function (b) {
      b.addEventListener('click', function () { var kv = b.dataset.f.split(':'); f[kv[0]] = kv[1]; apply(); });
    });
    apply();
  }

  // 상담신청
  var dlg = document.getElementById('lead-dialog'), form = document.getElementById('lead-form');
  if (!dlg) return;
  var msg = form.querySelector('.lead-msg'), btn = form.querySelector('.lead-submit');
  document.querySelectorAll('[data-lead]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); msg.textContent = ''; msg.className = 'lead-msg'; dlg.showModal(); form.phone.focus(); });
  });
  dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var phone = form.phone.value.trim();
    if (phone.replace(/\D/g, '').length < 9) { msg.textContent = '전화번호를 입력해 주세요.'; form.phone.focus(); return; }
    if (form.email.value && !form.email.checkValidity()) { msg.textContent = '이메일 형식을 확인해 주세요.'; form.email.focus(); return; }
    if (!form.agree.checked) { msg.textContent = '개인정보 수집·이용에 동의해 주세요.'; return; }
    btn.disabled = true; msg.className = 'lead-msg'; msg.textContent = '보내는 중입니다…';
    fetch('/api/lead', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: form.name.value, phone: phone, email: form.email.value, message: form.message.value, website: form.website.value, page: location.pathname })
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.d.error || '접수에 실패했습니다.');
        form.reset(); msg.className = 'lead-msg ok'; msg.textContent = '접수되었습니다. 평일 오전 중 연락드리겠습니다.';
      })
      .catch(function (err) { msg.textContent = (err.message || '접수에 실패했습니다.') + ' 급하시면 010-5516-0301로 전화 주세요.'; })
      .finally(function () { btn.disabled = false; });
  });
})();
