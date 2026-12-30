/* Light, dependency-free interactivity for Rishikesh's portfolio */

document.documentElement.classList.add("js-ready");

// 1. Saved replay answers for the Big Tech Finance Data Agent
const AGENT_REPLAYS = {
  amzn: {
    answer: "Amazon's revenue was $201.9 billion in the quarter ended September 2026.",
    type: "bars",
    bars: [
      { label: "Jun 25", value: "$168B", pct: 78.6 },
      { label: "Sep 25", value: "$180B", pct: 84.4 },
      { label: "Dec 25", value: "$213B", pct: 100.0 },
      { label: "Mar 26", value: "$182B", pct: 85.1 },
      { label: "Jun 26", value: "$201B", pct: 94.0 },
      { label: "Sep 26", value: "$202B", pct: 94.6 },
    ],
    sql: "SELECT period_end, revenue FROM (SELECT period_end, revenue FROM v_quarterly WHERE ticker = 'AMZN' AND NOT revenue IS NULL ORDER BY period_end DESC LIMIT 6) ORDER BY period_end LIMIT 200",
  },
  "net-income": {
    answer: "Alphabet earned the most net income over its last 12 quarters.",
    type: "kpi",
    value: "$454.2B",
    caption: "Total net income, quarters ended December 2023 to September 2026",
    sql: "SELECT ticker AS company, SUM(net_income) AS total_net_income, COUNT(*) AS quarters_included, MIN(period_end) AS first_period_end, MAX(period_end) AS last_period_end FROM (SELECT ticker, period_end, net_income, ROW_NUMBER() OVER (PARTITION BY ticker ORDER BY period_end DESC) AS rn FROM v_quarterly WHERE NOT net_income IS NULL) AS q WHERE rn <= 12 GROUP BY ticker ORDER BY total_net_income DESC LIMIT 1",
  },
  "gross-margin": {
    answer: "Together, the six companies kept 61.2% of revenue as gross profit.",
    type: "kpi",
    value: "61.2%",
    caption: "$438.8 billion of gross profit on $716.7 billion of revenue",
    sql: "SELECT ROUND(100.0 * SUM(q.revenue - q.cost_of_revenue) / SUM(q.revenue), 1) AS combined_gross_margin_pct, SUM(q.revenue - q.cost_of_revenue) AS combined_gross_profit_usd, SUM(q.revenue) AS combined_revenue_usd, COUNT(*) AS companies_included, MIN(q.period_end) AS earliest_period_end, MAX(q.period_end) AS latest_period_end FROM v_quarterly AS q WHERE q.period_end = (SELECT MAX(x.period_end) FROM v_quarterly AS x WHERE x.ticker = q.ticker AND NOT x.revenue IS NULL AND NOT x.cost_of_revenue IS NULL) LIMIT 200",
  },
  blocked: {
    answer: "The AI declined, and nothing changed.",
    type: "kpi",
    declined: true,
    value: "Declined",
    caption: "If it had tried, the safety guard would have stopped it: the AI can only read this database.",
    sql: "SELECT 'cannot answer from this data' AS note LIMIT 200",
  },
};

function renderAgentReplay(key) {
  const data = AGENT_REPLAYS[key];
  const answerEl = document.getElementById("demo-answer");
  const vizEl = document.getElementById("demo-viz");
  const sqlEl = document.getElementById("demo-sql");
  if (!data || !answerEl || !vizEl || !sqlEl) return;

  answerEl.textContent = data.answer;
  sqlEl.textContent = data.sql;
  vizEl.innerHTML = "";

  if (data.type === "bars") {
    const chart = document.createElement("div");
    chart.className = "bar-chart";
    chart.setAttribute("role", "img");
    chart.setAttribute("aria-label", "Amazon quarterly revenue from June 2025 to September 2026");

    data.bars.forEach((bar) => {
      const col = document.createElement("div");
      col.className = "bar-col";
      col.innerHTML = `
        <span class="bar-val">${bar.value}</span>
        <div class="bar-track">
          <div class="bar-fill" style="--pct:${bar.pct}"></div>
        </div>
        <span class="bar-label">${bar.label}</span>
      `;
      chart.appendChild(col);
    });
    vizEl.appendChild(chart);
  } else {
    const box = document.createElement("div");
    box.className = data.declined ? "demo-kpi is-declined" : "demo-kpi";
    const strong = document.createElement("strong");
    strong.textContent = data.value;
    const span = document.createElement("span");
    span.textContent = data.caption;
    box.append(strong, span);
    vizEl.appendChild(box);
  }
}

const demoButtons = document.querySelectorAll(".demo-q");
demoButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    demoButtons.forEach((b) => {
      b.classList.remove("is-active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("is-active");
    btn.setAttribute("aria-selected", "true");
    renderAgentReplay(btn.dataset.question);
  });
});
renderAgentReplay("amzn");

// 2. Experience tabs
const expTabs = document.querySelectorAll(".exp-tab");
const expPanels = document.querySelectorAll(".exp-panel");

expTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const targetId = tab.getAttribute("aria-controls");
    expTabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    expPanels.forEach((p) => {
      const isMatch = p.id === targetId;
      p.classList.toggle("is-active", isMatch);
      p.hidden = !isMatch;
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
  });
});

// 3. Light / dark theme toggle (saved in localStorage)
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = themeToggle ? themeToggle.querySelector(".theme-icon") : null;

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeIcon && themeToggle) {
    const isDark = theme === "dark";
    themeIcon.textContent = isDark ? "☀" : "☾";
    themeToggle.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  }
  try {
    localStorage.setItem("rishikesh-theme-v2", theme);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

try {
  const saved = localStorage.getItem("rishikesh-theme-v2");
  if (saved === "dark" || saved === "light") {
    setTheme(saved);
  } else {
    setTheme("dark");
  }
} catch {
  setTheme("dark");
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  });
}

// 4. Mobile menu toggle
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// 5. Highlight active nav link on scroll + subtle reveal animation
const revealEls = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.02, rootMargin: "0px 0px -10px 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));

  const sections = document.querySelectorAll("section[id]");
  const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]');
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navAnchors.forEach((a) => {
            a.classList.toggle("is-current", a.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );
  sections.forEach((sec) => navObserver.observe(sec));
} else {
  revealEls.forEach((el) => el.classList.add("is-visible"));
}

// 6. Subtle moving data-network background (distinct from smoky mist; respects reduced motion)
(function initNetworkBackground() {
  const canvas = document.getElementById("bg-canvas");
  if (!canvas || !canvas.getContext) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];
  let mouse = { x: null, y: null };
  const MAX_LINK_DIST = 145;
  const MOUSE_LINK_DIST = 170;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep density calm and fast across phone and laptop screens
    const count = Math.min(58, Math.max(24, Math.floor((width * height) / 26000)));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      r: Math.random() * 1.4 + 1.0,
      accent: Math.random() < 0.35,
    }));
  }

  function palette() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    return isLight
      ? { dot: "rgba(9, 9, 11, 0.20)", accentDot: "rgba(5, 150, 105, 0.45)", line: "9, 9, 11", accentLine: "5, 150, 105" }
      : { dot: "rgba(244, 244, 245, 0.28)", accentDot: "rgba(16, 185, 129, 0.65)", line: "244, 244, 245", accentLine: "16, 185, 129" };
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    const colors = palette();

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (n.x < -10) n.x = width + 10;
      if (n.x > width + 10) n.x = -10;
      if (n.y < -10) n.y = height + 10;
      if (n.y > height + 10) n.y = -10;

      // Connect nearby nodes with hairline lines
      for (let j = i + 1; j < nodes.length; j++) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < MAX_LINK_DIST) {
          const alpha = (1 - dist / MAX_LINK_DIST) * 0.16;
          const rgb = n.accent || m.accent ? colors.accentLine : colors.line;
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }

      // Gentle cursor tether on desktop
      if (mouse.x !== null && mouse.y !== null) {
        const mdx = n.x - mouse.x;
        const mdy = n.y - mouse.y;
        const mdist = Math.hypot(mdx, mdy);
        if (mdist < MOUSE_LINK_DIST) {
          const alpha = (1 - mdist / MOUSE_LINK_DIST) * 0.28;
          ctx.strokeStyle = `rgba(${colors.accentLine}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = n.accent ? colors.accentDot : colors.dot;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    },
    { passive: true }
  );
  window.addEventListener("pointerleave", () => {
    mouse.x = null;
    mouse.y = null;
  });

  resize();
  requestAnimationFrame(tick);
})();
