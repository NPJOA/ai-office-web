// 채팅 영역 세로 크기 조절
// 핸들을 위로 끌면 채팅 피드가 넓어지고, 아래로 끌면 좁아집니다.
// 위쪽 패널(브리핑·결론·안건·참가 설정)은 그만큼 줄거나 늘어나며 안에서 스크롤됩니다.
(function () {
  var pane = document.getElementById('upper-pane');
  var handle = document.getElementById('chat-resizer');
  var feed = document.getElementById('feed');
  if (!pane || !handle || !feed) return;

  var KEY = 'ai-office-upper-pane-height';
  var MIN_FEED = 140; // 채팅 피드 최소 높이(px)

  function maxPaneHeight() {
    return Math.max(0, pane.offsetHeight + feed.offsetHeight - MIN_FEED);
  }
  function syncAria() {
    var chat = Math.round(feed.offsetHeight);
    handle.setAttribute('aria-valuemin', String(MIN_FEED));
    handle.setAttribute('aria-valuemax', String(Math.round(pane.offsetHeight + feed.offsetHeight)));
    handle.setAttribute('aria-valuenow', String(chat));
    handle.setAttribute('aria-valuetext', '채팅 높이 ' + chat + 'px');
  }
  function apply(height, save) {
    var clamped = Math.min(Math.max(0, height), maxPaneHeight());
    pane.style.height = clamped + 'px';
    // 위쪽 패널이 위로 밀려 올라가며 스크롤돼 핸들 바로 위 설정 영역이 잘리지 않게 합니다.
    pane.scrollTop = pane.scrollHeight;
    syncAria();
    if (save) {
      try { localStorage.setItem(KEY, String(Math.round(clamped))); } catch (e) {}
    }
    return clamped;
  }

  // 로그인 전에는 채팅방이 숨겨져 높이를 잴 수 없으므로, 보일 때 저장값을 복원합니다.
  var restored = false;
  function restore() {
    if (restored || (!pane.offsetHeight && !feed.offsetHeight)) return;
    restored = true;
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved !== null && saved !== '' && isFinite(Number(saved))) apply(Number(saved), false);
    else { pane.scrollTop = pane.scrollHeight; syncAria(); }
  }
  restore();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(restore).observe(handle);
  }

  var dragging = false;
  var startY = 0;
  var startHeight = 0;
  var wasAtBottom = true;

  handle.addEventListener('pointerdown', function (e) {
    dragging = true;
    startY = e.clientY;
    startHeight = pane.offsetHeight;
    wasAtBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 80;
    if (handle.setPointerCapture && e.pointerId !== undefined) {
      try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    }
    document.body.classList.add('chat-resizing');
    e.preventDefault();
  });
  handle.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    apply(startHeight + (e.clientY - startY), false);
    if (wasAtBottom) feed.scrollTop = feed.scrollHeight;
  });
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    document.body.classList.remove('chat-resizing');
    apply(pane.offsetHeight, true);
  }
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);

  // 키보드: ↑ 채팅 확대, ↓ 채팅 축소, Home 최대, End 최소 (Shift = 크게)
  handle.addEventListener('keydown', function (e) {
    var step = e.shiftKey ? 48 : 16;
    if (e.key === 'ArrowUp') apply(pane.offsetHeight - step, true);
    else if (e.key === 'ArrowDown') apply(pane.offsetHeight + step, true);
    else if (e.key === 'Home') apply(0, true);
    else if (e.key === 'End') apply(maxPaneHeight(), true);
    else return;
    e.preventDefault();
  });

  // 두 번 클릭하면 기본 높이로 되돌립니다.
  handle.addEventListener('dblclick', function () {
    pane.style.height = '';
    pane.scrollTop = pane.scrollHeight;
    try { localStorage.removeItem(KEY); } catch (e) {}
    syncAria();
  });

  window.addEventListener('resize', function () {
    if (pane.style.height && feed.offsetHeight) apply(pane.offsetHeight, false);
  });
})();
