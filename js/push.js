// 앱 푸시: 원스토어 앱 푸시(AOM) 운영 화면.
// 일정·절차·성과 숫자는 사내 자료라 레포에 두지 않는다. 이 PC의 js/push-data.js (window.PUSH)에서 읽고,
// 파일이 없으면 안내만 보여 준다. 체크 표시는 이 브라우저에 저장한다.
(function () {
  const { h, n, pct, head, ext } = window.UI;
  const S = () => Store.state;
  const D = () => window.PUSH || {};
  const checks = () => (S().push || {}).checks || {};

  const COLS = [
    ['sent', '발송 건수'], ['visits', '방문'], ['users', '방문한 사람'], ['login', '로그인'], ['start', '재생 시작'], ['complete', '끝까지 본 회차'],
    ['paywall', '유료 화면 도달'], ['checkout', '결제 시작'], ['pay', '결제'],
  ];
  // 재생 시작은 횟수라 방문보다 많을 수 있다. 비율이 아니라 방문 한 번에 몇 번인지로 보여 준다.
  const per = (r) => (r.visits ? ((r.start || 0) / r.visits).toFixed(2) + '회' : '–');
  const cell = (v) => '<td class="num">' + (v == null ? '–' : n(v)) + '</td>';
  const sumRows = (rows) => COLS.reduce((a, c) => { a[c[0]] = (c[0] === 'sent' ? rows.length && rows.every((r) => r.sent != null) : rows.some((r) => r[c[0]] != null)) ? rows.reduce((t, r) => t + (r[c[0]] || 0), 0) : null; return a; }, {});

  // 줄=날짜 또는 푸시, 열=단계. 사람 수가 없는 표에서는 그 열을 뺀다.
  function table(rows, firstHead, first, total) {
    // 발송 건수와 사람 수는 값이 있는 표에서만 보여 준다.
    const hasSent = rows.some((r) => r.sent != null);
    const cols = COLS.filter((c) => (c[0] !== 'users' && c[0] !== 'sent') || rows.some((r) => r[c[0]] != null));
    const rate = (r) => (hasSent ? '<td class="num">' + (r.sent && r.visits != null ? pct(r.visits / r.sent, 2) : '–') + '</td>' : '');
    const line = (r) => cols.map((c) => cell(r[c[0]])).join('') + rate(r) + '<td class="num">' + per(r) + '</td>';
    const t = sumRows(rows);
    return '<div class="tablewrap"><table><thead><tr><th>' + firstHead + '</th>' + cols.map((c) => '<th class="num">' + c[1] + '</th>').join('') + (hasSent ? '<th class="num">발송 대비 방문</th>' : '') + '<th class="num">방문당 재생</th></tr></thead><tbody>' +
      (rows.length ? rows.map((r) => '<tr><td>' + first(r) + '</td>' + line(r) + '</tr>').join('') + (total ? '<tr class="total"><td>합계</td>' + line(t) + '</tr>' : '')
        : '<tr><td colspan="' + (cols.length + 3) + '" class="empty">기록이 없습니다</td></tr>') + '</tbody></table></div>';
  }

  function checklist(items) {
    const c = checks();
    return items.map((i) => '<label class="check' + (c[i.id] ? ' done' : '') + '"><input type="checkbox" data-chg="pushCheck" data-id="' + h(i.id) + '"' + (c[i.id] ? ' checked' : '') + '>' +
      '<span class="t">' + h(i.t) + (i.how ? '<br><span class="muted small">' + h(i.how) + '</span>' : '') + '</span></label>').join('');
  }
  const list = (items) => '<ul>' + items.map((x) => '<li>' + h(x) + '</li>').join('') + '</ul>';
  const doneOf = (items) => items.filter((i) => checks()[i.id]).length + '/' + items.length;

  window.Views.push = function () {
    const d = D();
    const title = head('앱 푸시', '원스토어 앱 푸시(AOM)로 숏드라마를 알린다. 계획 → 확인·공유 → 등록 → 결과 정리 순서로 돈다.',
      (d.wiki ? ext(d.wiki, '운영 방법 문서') : '') + (d.chat ? ext(d.chat, '팀즈 채팅방') : '') + (d.sheet ? ext(d.sheet, '12월 계획 엑셀') : ''));
    if (!d.updated) {
      return title + '<div class="notice info">푸시 일정과 성과는 사내 자료라 이 PC의 <code>js/push-data.js</code> 에만 둡니다. 파일이 없어 보여 줄 내용이 없습니다.</div>';
    }
    const daily = d.daily || [];
    const camps = d.campaigns || [];
    const t = sumRows(daily);
    const now = new Date();
    const today = (now.getMonth() + 1) + '/' + now.getDate();
    const sentKnown = camps.filter((r) => r.sent != null).length;
    const stat = (label, value, sub) => '<div class="card stat"><span class="label">' + label + '</span><span class="value">' + value + '</span><span class="sub">' + sub + '</span></div>';

    return title +
      (d.notice ? '<div class="notice warn">' + h(d.notice) + '</div>' : '') +
      '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">' +
        stat('보낸 푸시', n(camps.length) + '회', h(d.range || '') + (sentKnown ? ' · 발송 건수 확인 ' + sentKnown + '회' : '')) +
        stat('푸시로 온 방문', n(t.visits), '푸시 한 번에 ' + (camps.length ? n(t.visits / camps.length) : '–')) +
        stat('재생 시작', n(t.start), '방문 한 번에 ' + per(t)) +
        stat('결제', n(t.pay), '유료 화면 도달 ' + n(t.paywall)) +
      '</div>' +
      '<div class="card"><h2>예약 일정</h2><div class="tablewrap"><table><thead><tr><th>기간</th><th>대상</th><th>시간</th><th>비고</th></tr></thead><tbody>' +
        (d.schedule || []).map((x) => '<tr><td>' + h(x.period) + (x.now ? ' <span class="tag accent">지금</span>' : '') + '</td><td class="wrap">' + h(x.target) + '</td><td>' + h(x.time) + '</td><td class="wrap">' + h(x.note || '') + '</td></tr>').join('') +
        '</tbody></table></div>' + (d.rules ? list(d.rules) : '') + '</div>' +
      (d.plans || []).map((pl) => '<div class="card"><h2>12월 발송 계획 · ' + h(pl.name) + ' <span class="muted small">' + pl.rows.length + '건</span></h2>' +
        '<p class="muted small">대상: ' + h(pl.target || '') + '</p>' +
        '<div class="tablewrap"><table><thead><tr><th>날짜</th><th>시간</th><th>제목</th><th>내용</th></tr></thead><tbody>' +
        pl.rows.map((x) => '<tr' + (x.date === today ? ' style="font-weight:600"' : '') + '><td>' + h(x.date) + (x.date === today ? ' <span class="tag accent">오늘</span>' : '') + '</td><td>' + h(x.time) + '</td><td class="wrap">' + h(x.title) + '</td><td class="wrap">' + h(x.body) + '</td></tr>').join('') +
        '</tbody></table></div>' + (pl.note ? '<p class="muted small">' + h(pl.note) + '</p>' : '') + '</div>').join('') +
      '<div class="card"><h2>날짜별 성과 <span class="muted small">GA4 · ' + h(d.updated) + ' 기준</span></h2>' +
        table(daily, '날짜', (r) => h(r.date) + (r.partial ? ' <span class="tag warn">집계 중</span>' : ''), true) +
        '<p class="muted small">방문과 단계별 숫자는 GA4에서 푸시로 잡힌 방문만 센 값입니다. 재생 시작은 횟수입니다. 그날 방문에는 앞선 푸시를 늦게 연 방문도 들어 있습니다.</p></div>' +
      '<div class="card"><h2>푸시별 성과 <span class="muted small">' + h(d.range || '') + '</span></h2>' +
        table(camps, '푸시(캠페인 이름)', (r) => (r.date ? h(r.date) + ' ' : '') + '<code>' + h(r.name) + '</code>' + (r.note ? ' <span class="muted small">' + h(r.note) + '</span>' : ''), true) +
        '<p class="muted small">발송 건수는 어드민 「발송 예상건수」입니다. 어드민에서 확인한 회차만 적었고, 빈 칸은 확인 전입니다. 클릭은 원스토어 앱 GA에 있어 여기에는 없습니다.</p></div>' +
      '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">' +
        '<div class="card"><h2>발송 때마다 <span class="muted small">' + doneOf(d.routine || []) + '</span></h2>' + checklist(d.routine || []) +
          '<p><button class="sm" data-act="pushReset">다음 발송을 위해 체크 지우기</button></p></div>' +
        '<div class="card"><h2>처음 한 번 <span class="muted small">' + doneOf(d.setup || []) + '</span></h2>' + checklist(d.setup || []) + '</div>' +
      '</div>' +
      '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">' +
        (d.expand ? '<div class="card"><h2>대상 넓히기</h2>' + list(d.expand) + '</div>' : '') +
        (d.open ? '<div class="card"><h2>확인 안 된 것</h2>' + list(d.open) + '</div>' : '') +
      '</div>';
  };

  window.Actions.pushCheck = (el) => Store.update((s) => {
    s.push = s.push || { checks: {} };
    if (el.checked) s.push.checks[el.dataset.id] = true; else delete s.push.checks[el.dataset.id];
  });
  // 발송 때마다 하는 일만 지운다. 처음 한 번 하는 일은 그대로 둔다.
  window.Actions.pushReset = () => Store.update((s) => {
    const c = (s.push || {}).checks || {};
    (D().routine || []).forEach((i) => delete c[i.id]);
  });
})();
