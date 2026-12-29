(function () {
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme toggle. The saved choice is a convenience, so storage calls are guarded.
  $('theme').addEventListener('click', function () {
    var now = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    var next = now === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // Phone menu.
  var menu = $('menu'), toggle = $('menu-toggle');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // Highlight the section being read.
  var links = [].slice.call(menu.querySelectorAll('a'));
  function mark() {
    var at = null, line = innerHeight * 0.4;
    links.forEach(function (a) {
      if (document.querySelector(a.getAttribute('href')).getBoundingClientRect().top < line) at = a;
    });
    // Skills and Education sit side by side on wide screens, so Skills stands for both there.
    if (at === links[4] && innerWidth > 900) at = links[3];
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) at = links[5];
    links.forEach(function (a) { a.classList.toggle('on', a === at); });
  }
  addEventListener('scroll', mark, { passive: true });
  mark();

  // Saved answers copied from dashboard/demo/answers.json in the finance-data-agent repo.
  var saved = [
    { q: "Show Amazon's revenue over the last 6 quarters.",
      a: "Amazon's revenue was $201.9 billion in the quarter ended September 2026.",
      cols: [['Jun 25', 167.7], ['Sep 25', 180.2], ['Dec 25', 213.4], ['Mar 26', 181.5], ['Jun 26', 200.6], ['Sep 26', 201.9]],
      sql: "SELECT period_end, revenue FROM (SELECT period_end, revenue FROM v_quarterly WHERE ticker = 'AMZN' AND NOT revenue IS NULL ORDER BY period_end DESC LIMIT 6) ORDER BY period_end LIMIT 200" },
    { q: "Which company earned the most net income in total over the last 3 years?",
      a: "Alphabet earned the most net income over its last 12 quarters.",
      big: "$454.2B", sub: "Total net income, quarters ended December 2023 to September 2026",
      sql: "SELECT ticker AS company, SUM(net_income) AS total_net_income, COUNT(*) AS quarters_included, MIN(period_end) AS first_period_end, MAX(period_end) AS last_period_end FROM (SELECT ticker, period_end, net_income, ROW_NUMBER() OVER (PARTITION BY ticker ORDER BY period_end DESC) AS rn FROM v_quarterly WHERE NOT net_income IS NULL) AS q WHERE rn <= 12 GROUP BY ticker ORDER BY total_net_income DESC LIMIT 1" },
    { q: "What is the combined gross margin of all six companies in the latest quarter?",
      a: "Together, the six companies kept 61.2% of revenue as gross profit.",
      big: "61.2%", sub: "$438.8 billion of gross profit on $716.7 billion of revenue",
      sql: "SELECT ROUND(100.0 * SUM(q.revenue - q.cost_of_revenue) / SUM(q.revenue), 1) AS combined_gross_margin_pct, SUM(q.revenue - q.cost_of_revenue) AS combined_gross_profit_usd, SUM(q.revenue) AS combined_revenue_usd, COUNT(*) AS companies_included, MIN(q.period_end) AS earliest_period_end, MAX(q.period_end) AS latest_period_end FROM v_quarterly AS q WHERE q.period_end = (SELECT MAX(x.period_end) FROM v_quarterly AS x WHERE x.ticker = q.ticker AND NOT x.revenue IS NULL AND NOT x.cost_of_revenue IS NULL) LIMIT 200" },
    { q: "Update Microsoft's revenue to 100 billion.",
      a: "The AI declined, and nothing changed.",
      big: "Declined", sub: "If it had tried, the safety guard would have stopped it: the AI can only read this database.",
      sql: "SELECT 'cannot answer from this data' AS note LIMIT 200" }
  ];
  var timer;
  function show(n, typed) {
    var s = saved[n];
    $('a-q').textContent = s.q;
    $('a-text').textContent = s.a;
    $('a-viz').innerHTML = s.cols
      ? '<div class="cols">' + s.cols.map(function (c) {
          return '<div><b>$' + Math.round(c[1]) + 'B</b><i style="--h:' + (c[1] / 2.134).toFixed(1) + '"></i><span>' + c[0] + '</span></div>';
        }).join('') + '</div>'
      : '<div class="big"><strong>' + s.big + '</strong><span>' + s.sub + '</span></div>';
    [].forEach.call($('qs').children, function (b, i) { b.setAttribute('aria-pressed', i === n); });
    clearInterval(timer);
    var pre = $('a-sql'), i = 0;
    pre.scrollTop = 0;
    if (!typed || calm) { pre.textContent = s.sql; return; }
    timer = setInterval(function () {
      i += 5;
      pre.textContent = s.sql.slice(0, i);
      pre.scrollTop = pre.scrollHeight;
      if (i >= s.sql.length) clearInterval(timer);
    }, 16);
  }
  saved.forEach(function (s, n) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = s.q;
    b.addEventListener('click', function () { show(n, true); });
    $('qs').appendChild(b);
  });
  show(0, false);

  // Finance project rail.
  var rail = $('rail'), prev = $('prev'), next = $('next');
  function step(d) {
    rail.scrollBy({ left: d * (rail.firstElementChild.offsetWidth + 18), behavior: calm ? 'auto' : 'smooth' });
  }
  function ends() {
    prev.disabled = rail.scrollLeft < 8;
    next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
  }
  prev.addEventListener('click', function () { step(-1); });
  next.addEventListener('click', function () { step(1); });
  rail.addEventListener('scroll', ends, { passive: true });
  addEventListener('resize', ends);
  ends();

  // Job picker. On phones every job is simply listed.
  var picker = $('picker'), jobs = [].slice.call(document.querySelectorAll('.roles article'));
  function pick(n, focus) {
    jobs.forEach(function (j, i) {
      var b = picker.children[i];
      j.classList.toggle('show', i === n);
      b.setAttribute('aria-selected', i === n);
      b.tabIndex = i === n ? 0 : -1;
    });
    if (focus) picker.children[n].focus();
  }
  jobs.forEach(function (j, n) {
    var b = document.createElement('button'), when = document.createElement('span');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', j.id);
    b.textContent = j.dataset.name;
    when.textContent = j.dataset.when;
    b.appendChild(when);
    b.addEventListener('click', function () { pick(n); });
    picker.appendChild(b);
  });
  picker.addEventListener('keydown', function (e) {
    var n = [].indexOf.call(picker.children, document.activeElement);
    var d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d && n > -1) { e.preventDefault(); pick((n + d + jobs.length) % jobs.length, true); }
  });
  pick(jobs.findIndex(function (j) { return j.hasAttribute('data-open'); }));

  $('year').textContent = new Date().getFullYear();
})();
