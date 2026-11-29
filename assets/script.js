(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme toggle. The saved choice is a convenience only, so every storage call is guarded.
  var themeBtn = document.getElementById('theme');
  function systemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function currentTheme() {
    return root.getAttribute('data-theme') || (systemDark() ? 'dark' : 'light');
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Mobile menu.
  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('menu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        menu.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Rotating focus line. The first phrase is already in the HTML, so the page is complete without this.
  var el = document.getElementById('typed');
  if (el && !reduce) {
    var phrases = ['AI in finance', 'financial modeling', 'data and business analytics'];
    var p = 0, i = phrases[0].length, deleting = true;
    var tick = function () {
      if (deleting) {
        i--;
        if (i <= 0) { deleting = false; p = (p + 1) % phrases.length; i = 0; }
      } else {
        i++;
        if (i >= phrases[p].length) {
          deleting = true;
          el.textContent = phrases[p];
          return setTimeout(tick, 2200);
        }
      }
      el.textContent = phrases[p].slice(0, Math.max(i, 0));
      setTimeout(tick, deleting ? 35 : 70);
    };
    setTimeout(tick, 2200);
  }

  // Scroll progress bar.
  var bar = document.getElementById('progress');
  if (bar) {
    var ticking = false;
    var update = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = h > 0 ? Math.min(window.scrollY / h, 1) : 0;
      bar.style.transform = 'scaleX(' + ratio + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Count-up for the highlight figures. The final value is already in the HTML.
  function countUp(node) {
    var to = parseFloat(node.getAttribute('data-to'));
    var dec = parseInt(node.getAttribute('data-dec') || '0', 10);
    var pre = node.getAttribute('data-prefix') || '';
    var suf = node.getAttribute('data-suffix') || '';
    var start = null, dur = 1100;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      var v = to * eased;
      node.textContent = pre + (dec ? v.toFixed(dec) : Math.round(v)) + suf;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Reveal on scroll, and count-ups when the numbers come into view.
  if ('IntersectionObserver' in window) {
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); }
      });
    }, { threshold: 0.05 });
    document.querySelectorAll('.reveal').forEach(function (n) { reveal.observe(n); });

    if (!reduce) {
      var counts = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { countUp(en.target); counts.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
      document.querySelectorAll('.fig[data-to]').forEach(function (n) { counts.observe(n); });
    }
  }
  window.addEventListener('beforeprint', function () {
    document.querySelectorAll('.reveal').forEach(function (n) { n.classList.add('in'); });
  });

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
