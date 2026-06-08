import {
  ALL_CODES,
  ALBUM_TOTAL,
  CODE_META,
  SECTIONS,
  TOTAL_STICKERS,
  isAlbumCode,
} from "./catalog.js";

const STORAGE_KEY = "wc2026-sticker-tracker-v2";

/** @typedef {'missing' | 'stuck' | 'spare'} StickerStatus */

/** @type {Record<string, { status: StickerStatus, spareCount: number }>} */
let stickers = {};

let activeFilter = "all";
let activeSection = "all";
let searchQuery = "";

function defaultSticker() {
  return { status: "missing", spareCount: 0 };
}

function loadStickers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      stickers = initStickers();
      return;
    }
    const parsed = JSON.parse(raw);
    stickers = initStickers();
    for (const code of ALL_CODES) {
      const entry = parsed[code];
      if (entry && ["missing", "stuck", "spare"].includes(entry.status)) {
        stickers[code] = {
          status: entry.status,
          spareCount: entry.status === "spare" ? Math.max(1, entry.spareCount || 1) : 0,
        };
      }
    }
  } catch {
    stickers = initStickers();
  }
}

function initStickers() {
  const map = {};
  for (const code of ALL_CODES) map[code] = defaultSticker();
  return map;
}

function saveStickers() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stickers));
}

function cycleForward(code) {
  const s = stickers[code];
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
  updateStickerEl(code);
  updateStats();
}

function cycleBackward(code) {
  const s = stickers[code];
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
  updateStickerEl(code);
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
  let albumStuck = 0;

  for (const code of ALL_CODES) {
    const s = stickers[code];
    if (s.status === "missing") missing++;
    else if (s.status === "stuck") {
      stuck++;
      if (isAlbumCode(code)) albumStuck++;
    } else if (s.status === "spare") {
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
    albumStuck,
  };
}

function codeInSection(code, sectionId) {
  if (sectionId === "all") return true;
  const meta = CODE_META[code];
  if (!meta) return false;
  if (sectionId === "fwc") return meta.section === "fwc";
  if (sectionId === "coca-cola") return meta.section === "coca-cola";
  if (sectionId.startsWith("group-")) {
    const group = sectionId.slice(6).toUpperCase();
    return meta.group === group;
  }
  return meta.section === sectionId;
}

function stickerMatchesFilter(code) {
  const s = stickers[code];
  if (activeFilter === "missing" && s.status !== "missing") return false;
  if (activeFilter === "stuck" && s.status !== "stuck") return false;
  if (activeFilter === "spare" && s.status !== "spare") return false;

  if (!codeInSection(code, activeSection)) return false;

  if (searchQuery) {
    const q = searchQuery.trim().toLowerCase();
    const meta = CODE_META[code];
    const haystack = [
      code.toLowerCase(),
      meta?.title?.toLowerCase() ?? "",
      meta?.team?.toLowerCase() ?? "",
      meta?.teamCode?.toLowerCase() ?? "",
      meta?.sectionLabel?.toLowerCase() ?? "",
    ].join(" ");
    if (!haystack.includes(q)) return false;
  }

  return true;
}

function updateStats() {
  const stats = computeStats();
  const pct = ((stats.albumStuck / ALBUM_TOTAL) * 100).toFixed(1);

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
  document.getElementById("progressBar").setAttribute("aria-valuenow", String(stats.albumStuck));
  document.getElementById("progressLabel").textContent =
    `${stats.albumStuck} / ${ALBUM_TOTAL} album stuck (${pct}%) · ${TOTAL_STICKERS} total incl. Coca-Cola`;
}

function createStickerEl(code) {
  const s = stickers[code];
  const meta = CODE_META[code];
  const el = document.createElement("button");
  el.type = "button";
  el.className = `sticker sticker--${s.status}`;
  el.dataset.code = code;
  el.title = meta?.title ?? code;
  el.setAttribute("aria-label", `${code}, ${getStatusLabel(s)}`);
  el.innerHTML = `
    <span class="sticker__code">${code}</span>
    <span class="sticker__status">${s.status === "spare" ? `×${s.spareCount}` : s.status === "stuck" ? "✓" : "—"}</span>
  `;

  el.addEventListener("click", (e) => {
    e.preventDefault();
    cycleForward(code);
  });

  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    cycleBackward(code);
  });

  let pressTimer;
  el.addEventListener("touchstart", () => {
    pressTimer = setTimeout(() => {
      cycleBackward(code);
      navigator.vibrate?.(10);
    }, 500);
  }, { passive: true });

  el.addEventListener("touchend", () => clearTimeout(pressTimer));
  el.addEventListener("touchmove", () => clearTimeout(pressTimer));

  return el;
}

function updateStickerEl(code) {
  const el = document.querySelector(`.sticker[data-code="${CSS.escape(code)}"]`);
  if (!el) return;
  const s = stickers[code];
  el.className = `sticker sticker--${s.status}${stickerMatchesFilter(code) ? "" : " sticker--hidden"}`;
  el.setAttribute("aria-label", `${code}, ${getStatusLabel(s)}`);
  el.querySelector(".sticker__status").textContent =
    s.status === "spare" ? `×${s.spareCount}` : s.status === "stuck" ? "✓" : "—";
}

function appendStickers(container, codes) {
  let visible = 0;
  for (const code of codes) {
    const el = createStickerEl(code);
    if (!stickerMatchesFilter(code)) el.classList.add("sticker--hidden");
    else visible++;
    container.appendChild(el);
  }
  return visible;
}

function addHeading(container, text, className = "section-heading") {
  const heading = document.createElement("h2");
  heading.className = className;
  heading.textContent = text;
  container.appendChild(heading);
  return heading;
}

function renderGrid() {
  const grid = document.getElementById("stickerGrid");
  grid.innerHTML = "";
  let visibleTotal = 0;
  const showStructure = activeSection === "all" && !searchQuery && activeFilter === "all";

  if (showStructure) {
    for (const section of SECTIONS) {
      if (section.id === "all") continue;

      if (section.type === "fwc") {
        const heading = addHeading(grid, section.label);
        const visible = appendStickers(grid, section.stickers.map((s) => s.code));
        if (visible === 0) heading.classList.add("sticker--hidden");
        visibleTotal += visible;
        continue;
      }

      if (section.type === "group") {
        const groupHeading = addHeading(grid, section.label, "section-heading section-heading--group");
        let groupVisible = 0;

        for (const team of section.teams) {
          const teamHeading = addHeading(
            grid,
            `${team.code} — ${team.name} (${team.code}1–${team.code}20)`,
            "section-heading section-heading--team"
          );
          const visible = appendStickers(grid, team.stickers.map((s) => s.code));
          if (visible === 0) teamHeading.classList.add("sticker--hidden");
          groupVisible += visible;
        }

        if (groupVisible === 0) groupHeading.classList.add("sticker--hidden");
        visibleTotal += groupVisible;
        continue;
      }

      if (section.type === "coca-cola") {
        const heading = addHeading(grid, `${section.label} (CC1–CC12)`);
        const visible = appendStickers(grid, section.stickers.map((s) => s.code));
        if (visible === 0) heading.classList.add("sticker--hidden");
        visibleTotal += visible;
      }
    }
  } else {
    let codes = ALL_CODES;
    if (activeSection !== "all") {
      codes = ALL_CODES.filter((code) => codeInSection(code, activeSection));
    }
    visibleTotal = appendStickers(grid, codes);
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
    const code = el.dataset.code;
    el.classList.toggle("sticker--hidden", !stickerMatchesFilter(code));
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
  select.innerHTML = "";

  for (const section of SECTIONS) {
    if (section.id === "all") {
      const opt = document.createElement("option");
      opt.value = "all";
      opt.textContent = "All sections";
      select.appendChild(opt);
      continue;
    }

    if (section.type === "group") {
      const groupOpt = document.createElement("option");
      groupOpt.value = section.id;
      groupOpt.textContent = section.label;
      select.appendChild(groupOpt);

      for (const team of section.teams) {
        const opt = document.createElement("option");
        opt.value = team.id;
        opt.textContent = `  ${team.code} — ${team.name}`;
        select.appendChild(opt);
      }
      continue;
    }

    const opt = document.createElement("option");
    opt.value = section.id;
    opt.textContent = section.label;
    select.appendChild(opt);
  }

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
      if (activeSection === "all" && !searchQuery) renderGrid();
      else applyFilters();
    });
  });

  document.getElementById("searchInput").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (activeSection === "all" && activeFilter === "all" && !searchQuery) renderGrid();
    else if (activeSection === "all" && activeFilter === "all") renderGrid();
    else applyFilters();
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
        for (const code of ALL_CODES) {
          const entry = parsed[code];
          if (entry && ["missing", "stuck", "spare"].includes(entry.status)) {
            stickers[code] = {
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
    if (confirm(`Reset all ${TOTAL_STICKERS} stickers to Missing? This cannot be undone.`)) {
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
