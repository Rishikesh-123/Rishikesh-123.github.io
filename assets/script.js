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
    localStorage.setItem("rishikesh-theme", theme);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

try {
  const saved = localStorage.getItem("rishikesh-theme");
  if (saved === "dark" || saved === "light") {
    setTheme(saved);
  }
} catch {
  // Default remains light.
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
    { threshold: 0.1 }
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
