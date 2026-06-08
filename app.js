const TOTAL_STICKERS = 980;
const STICKERS_PER_TEAM = 20;
const TEAM_COUNT = 48;
const STORAGE_KEY = "wc2026-sticker-tracker-v1";

/** @typedef {'missing' | 'stuck' | 'spare'} StickerStatus */

/** @type {Record<number, { status: StickerStatus, spareCount: number }>} */
let stickers = {};

let activeFilter = "all";
let activeSection = "all";
let searchQuery = "";

const sections = buildSections();

function buildSections() {
  const result = [{ id: "all", label: "All sections" }];
  for (let t = 1; t <= TEAM_COUNT; t++) {
    const start = (t - 1) * STICKERS_PER_TEAM + 1;
    const end = t * STICKERS_PER_TEAM;
    result.push({
      id: `team-${t}`,
      label: `Team ${t} (${start}–${end})`,
      start,
      end,
    });
  }
  result.push({
    id: "extras",
    label: `Extras (${TEAM_COUNT * STICKERS_PER_TEAM + 1}–${TOTAL_STICKERS})`,
    start: TEAM_COUNT * STICKERS_PER_TEAM + 1,
    end: TOTAL_STICKERS,
  });
  return result;
}

function defaultSticker() {
  return { status: "missing", spareCount: 0 };
}

function loadStickers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initStickers();
    const parsed = JSON.parse(raw);
    stickers = {};
    for (let i = 1; i <= TOTAL_STICKERS; i++) {
      const entry = parsed[i];
      if (entry && ["missing", "stuck", "spare"].includes(entry.status)) {
        stickers[i] = {
          status: entry.status,
          spareCount: entry.status === "spare" ? Math.max(1, entry.spareCount || 1) : 0,
        };
      } else {
        stickers[i] = defaultSticker();
      }
    }
  } catch {
    stickers = initStickers();
  }
}

function initStickers() {
  const map = {};
  for (let i = 1; i <= TOTAL_STICKERS; i++) {
    map[i] = defaultSticker();
  }
  return map;
}

function saveStickers() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stickers));
}

function cycleForward(num) {
  const s = stickers[num];
  if (s.status === "missing") {
    s.status = "stuck";
    s.spareCount = 0;
  } else if (s.status === "stuck") {
    s.status = "spare";
    s.spareCount = 1;
  } else {
    s.spareCount += 1;
  }
  saveStickers();
  updateStickerEl(num);
  updateStats();
}

function cycleBackward(num) {
  const s = stickers[num];
  if (s.status === "spare" && s.spareCount > 1) {
    s.spareCount -= 1;
  } else if (s.status === "spare") {
    s.status = "stuck";
    s.spareCount = 0;
  } else if (s.status === "stuck") {
    s.status = "missing";
    s.spareCount = 0;
  }
  saveStickers();
  updateStickerEl(num);
  updateStats();
}

function getStatusLabel(s) {
  if (s.status === "missing") return "Missing";
  if (s.status === "stuck") return "Stuck";
  return `Spare ×${s.spareCount}`;
}

function computeStats() {
  let missing = 0;
  let stuck = 0;
  let spareStickers = 0;
  let totalSpares = 0;

  for (let i = 1; i <= TOTAL_STICKERS; i++) {
    const s = stickers[i];
    if (s.status === "missing") missing++;
    else if (s.status === "stuck") stuck++;
    else if (s.status === "spare") {
      spareStickers++;
      totalSpares += s.spareCount;
    }
  }

  return {
    missing,
    stuck,
    spareStickers,
    totalSpares,
    duplicates: totalSpares - spareStickers,
    completion: stuck,
  };
}

function stickerMatchesFilter(num) {
  const s = stickers[num];
  if (activeFilter === "missing" && s.status !== "missing") return false;
  if (activeFilter === "stuck" && s.status !== "stuck") return false;
  if (activeFilter === "spare" && s.status !== "spare") return false;

  if (activeSection !== "all") {
    const section = sections.find((sec) => sec.id === activeSection);
    if (section && (num < section.start || num > section.end)) return false;
  }

  if (searchQuery) {
    const q = searchQuery.trim();
    if (q.includes("-")) {
      const [a, b] = q.split("-").map((x) => parseInt(x.trim(), 10));
      if (!isNaN(a) && !isNaN(b)) {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        if (num < lo || num > hi) return false;
      } else if (!String(num).includes(q)) {
        return false;
      }
    } else if (!String(num).includes(q)) {
      return false;
    }
  }

  return true;
}

function shouldShowSectionHeading(section, visibleCount) {
  if (activeSection !== "all") return false;
  if (searchQuery || activeFilter !== "all") return false;
  return visibleCount > 0;
}

function updateStats() {
  const stats = computeStats();
  const pct = ((stats.completion / TOTAL_STICKERS) * 100).toFixed(1);

  document.getElementById("statsBar").innerHTML = `
    <div class="stat-card stat-card--missing">
      <div class="stat-card__label">Missing</div>
      <div class="stat-card__value">${stats.missing}</div>
    </div>
    <div class="stat-card stat-card--stuck">
      <div class="stat-card__label">Stuck</div>
      <div class="stat-card__value">${stats.stuck}</div>
    </div>
    <div class="stat-card stat-card--spare">
      <div class="stat-card__label">Spare types</div>
      <div class="stat-card__value">${stats.spareStickers}</div>
    </div>
    <div class="stat-card stat-card--dupes">
      <div class="stat-card__label">Extra copies</div>
      <div class="stat-card__value">${stats.duplicates}</div>
    </div>
  `;

  document.getElementById("progressFill").style.width = `${pct}%`;
  document.getElementById("progressBar").setAttribute("aria-valuenow", String(stats.completion));
  document.getElementById("progressLabel").textContent =
    `${stats.completion} / ${TOTAL_STICKERS} stuck (${pct}% complete)`;
}

function createStickerEl(num) {
  const s = stickers[num];
  const el = document.createElement("button");
  el.type = "button";
  el.className = `sticker sticker--${s.status}`;
  el.dataset.num = String(num);
  el.setAttribute("aria-label", `Sticker ${num}, ${getStatusLabel(s)}`);
  el.innerHTML = `
    <span class="sticker__num">${num}</span>
    <span class="sticker__status">${s.status === "spare" ? `×${s.spareCount}` : s.status === "stuck" ? "✓" : "—"}</span>
  `;

  el.addEventListener("click", (e) => {
    e.preventDefault();
    cycleForward(num);
  });

  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    cycleBackward(num);
  });

  let pressTimer;
  el.addEventListener("touchstart", (e) => {
    pressTimer = setTimeout(() => {
      cycleBackward(num);
      navigator.vibrate?.(10);
    }, 500);
  }, { passive: true });

  el.addEventListener("touchend", () => clearTimeout(pressTimer));
  el.addEventListener("touchmove", () => clearTimeout(pressTimer));

  return el;
}

function updateStickerEl(num) {
  const el = document.querySelector(`.sticker[data-num="${num}"]`);
  if (!el) return;
  const s = stickers[num];
  el.className = `sticker sticker--${s.status}${stickerMatchesFilter(num) ? "" : " sticker--hidden"}`;
  el.setAttribute("aria-label", `Sticker ${num}, ${getStatusLabel(s)}`);
  el.querySelector(".sticker__status").textContent =
    s.status === "spare" ? `×${s.spareCount}` : s.status === "stuck" ? "✓" : "—";
}

function renderGrid() {
  const grid = document.getElementById("stickerGrid");
  grid.innerHTML = "";
  let visibleTotal = 0;

  if (activeSection === "all" && !searchQuery && activeFilter === "all") {
    for (const section of sections) {
      if (section.id === "all") continue;
      const heading = document.createElement("h2");
      heading.className = "section-heading";
      heading.textContent = section.label;
      grid.appendChild(heading);

      let sectionVisible = 0;
      for (let num = section.start; num <= section.end; num++) {
        const el = createStickerEl(num);
        if (!stickerMatchesFilter(num)) el.classList.add("sticker--hidden");
        else sectionVisible++;
        grid.appendChild(el);
      }
      if (sectionVisible === 0) heading.classList.add("sticker--hidden");
      visibleTotal += sectionVisible;
    }
  } else {
    const section = sections.find((s) => s.id === activeSection);
    const start = section?.start ?? 1;
    const end = section?.end ?? TOTAL_STICKERS;

    for (let num = start; num <= end; num++) {
      const el = createStickerEl(num);
      if (!stickerMatchesFilter(num)) el.classList.add("sticker--hidden");
      else visibleTotal++;
      grid.appendChild(el);
    }
  }

  if (visibleTotal === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No stickers match your filters.";
    grid.appendChild(empty);
  }
}

function applyFilters() {
  document.querySelectorAll(".sticker").forEach((el) => {
    const num = parseInt(el.dataset.num, 10);
    el.classList.toggle("sticker--hidden", !stickerMatchesFilter(num));
  });

  document.querySelectorAll(".section-heading").forEach((heading) => {
    let next = heading.nextElementSibling;
    let anyVisible = false;
    while (next && !next.classList.contains("section-heading")) {
      if (next.classList.contains("sticker") && !next.classList.contains("sticker--hidden")) {
        anyVisible = true;
        break;
      }
      next = next.nextElementSibling;
    }
    heading.classList.toggle("sticker--hidden", !anyVisible);
  });

  const empty = document.querySelector(".empty-state");
  if (empty) {
    const visible = document.querySelectorAll(".sticker:not(.sticker--hidden)").length;
    empty.classList.toggle("sticker--hidden", visible > 0);
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("toast--visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("toast--visible"), 2800);
}

function setupSectionSelect() {
  const select = document.getElementById("sectionSelect");
  sections.forEach((sec) => {
    const opt = document.createElement("option");
    opt.value = sec.id;
    opt.textContent = sec.label;
    select.appendChild(opt);
  });
  select.addEventListener("change", () => {
    activeSection = select.value;
    renderGrid();
  });
}

function setupFilters() {
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("filter-btn--active"));
      btn.classList.add("filter-btn--active");
      activeFilter = btn.dataset.filter;
      if (activeSection === "all" && !searchQuery) {
        renderGrid();
      } else {
        applyFilters();
      }
    });
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (activeSection !== "all" || activeFilter !== "all") {
      applyFilters();
    } else if (searchQuery) {
      renderGrid();
    } else {
      renderGrid();
    }
  });
}

function setupDataActions() {
  document.getElementById("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(stickers, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wc2026-stickers-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Collection exported");
  });

  document.getElementById("importInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        for (let i = 1; i <= TOTAL_STICKERS; i++) {
          const entry = parsed[i];
          if (entry && ["missing", "stuck", "spare"].includes(entry.status)) {
            stickers[i] = {
              status: entry.status,
              spareCount: entry.status === "spare" ? Math.max(1, entry.spareCount || 1) : 0,
            };
          }
        }
        saveStickers();
        renderGrid();
        updateStats();
        showToast("Collection imported");
      } catch {
        showToast("Invalid backup file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (confirm("Reset all 980 stickers to Missing? This cannot be undone.")) {
      stickers = initStickers();
      saveStickers();
      renderGrid();
      updateStats();
      showToast("Collection reset");
    }
  });
}

function init() {
  loadStickers();
  setupSectionSelect();
  setupFilters();
  setupDataActions();
  renderGrid();
  updateStats();
}

init();
