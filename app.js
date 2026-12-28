const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (tg) {
  tg.ready();
  tg.expand();
}

// Замени на HTTPS-URL твоего бэкенда (например, через Cloudflare Tunnel или хостинг).
// Если оставить пустым, откроется локальный демо-режим с примерами.
const API_BASE = "";

const MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
];

const FAMILY_DAYS = {
  "2027-01-31": { kind: "BIG DAY", label: "Большой выход" },
  "2027-02-28": { kind: "COZY DAY", label: "Уютный день" },
  "2027-03-28": { kind: "BIG DAY", label: "Большой выход" },
  "2027-04-25": { kind: "COZY DAY", label: "Уютный день" },
  "2027-05-30": { kind: "BIG DAY", label: "Большой выход" },
  "2027-06-27": { kind: "COZY DAY", label: "Уютный день" },
  "2027-07-25": { kind: "BIG DAY", label: "Большой выход" },
  "2027-08-29": { kind: "COZY DAY", label: "Уютный день" },
  "2027-09-26": { kind: "BIG DAY", label: "Большой выход" },
  "2027-10-31": { kind: "COZY DAY", label: "Уютный день" },
  "2027-11-28": { kind: "BIG DAY", label: "Большой выход" },
  "2027-12-26": { kind: "COZY DAY", label: "Уютный день" },
};

const BIRTHDAYS = {
  "2027-02-26": "ДР брата",
  "2027-06-19": "ДР Леры",
  "2027-08-28": "ДР папы",
  "2027-09-15": "ДР мамы",
};
const ANDY_BDAY = "2027-04-08";

const state = {
  month: 0, // 0..11
  selectedIso: "2027-01-31",
  wishCat: "movie",
  wishlist: {
    movie: [{ title: "Пример фильма", note: "Добавь свой в вишлист" }],
    restaurant: [{ title: "Пример ресторана", note: "Уютный столик на четверых" }],
  },
  optionsByMonth: {
    1: [
      { id: 1, title: "Термы / аквапарк", votes: 0 },
      { id: 2, title: "Спа-день всей семьёй", votes: 0 },
    ],
  },
  plans: {},
  album: [],
};

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Telegram-Init-Data": tg ? tg.initData || "" : "",
  };
}

async function api(path, opts = {}) {
  if (!API_BASE) return null;
  const res = await fetch(API_BASE + path, {
    ...opts,
    headers: { ...authHeaders(), ...(opts.headers || {}) },
  });
  if (!res.ok) throw new Error("API error");
  return res.json();
}

function updateCountdown() {
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const dates = Object.keys(FAMILY_DAYS).sort();
  const next = dates.find((d) => d >= todayIso) || dates[0];
  const diff = Math.max(0, Math.ceil((new Date(next) - new Date(todayIso)) / 86400000));
  document.getElementById("countdownBadge").textContent = `До FD: ${diff} дн.`;
}

function renderCalendar() {
  const m = state.month;
  document.getElementById("monthLabel").textContent = `${MONTHS[m]} 2027`;
  const grid = document.getElementById("calendarGrid");
  grid.innerHTML = "";

  const firstDay = new Date(2027, m, 1);
  const offset = (firstDay.getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(2027, m + 1, 0).getDate();

  for (let i = 0; i < offset; i++) {
    const empty = document.createElement("div");
    empty.className = "day empty";
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `2027-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const el = document.createElement("button");
    el.className = "day";
    el.textContent = d;

    const fd = FAMILY_DAYS[iso];
    if (fd) el.classList.add(fd.kind === "BIG DAY" ? "big" : "cozy");
    if (BIRTHDAYS[iso]) el.classList.add("bday");
    if (iso === ANDY_BDAY) el.classList.add("andy");
    if (iso === state.selectedIso) el.classList.add("selected");

    el.addEventListener("click", () => {
      state.selectedIso = iso;
      renderCalendar();
      renderDayCard();
    });
    grid.appendChild(el);
  }
}

function renderDayCard() {
  const iso = state.selectedIso;
  const monthNum = Number(iso.slice(5, 7));
  const fd = FAMILY_DAYS[iso];
  const bday = BIRTHDAYS[iso];
  const isAndy = iso === ANDY_BDAY;
  const plan = state.plans[monthNum];

  document.getElementById("selectedDateLabel").textContent = iso;
  document.getElementById("selectedTypeLabel").textContent =
    fd ? `${fd.kind} — ${fd.label}` : bday ? `🎂 ${bday}` : isAndy ? "🐾 День рождения Энди" : "Обычный день";
  document.getElementById("selectedStatusTag").textContent = plan ? "Утверждено" : "Обсуждение";
  document.getElementById("selectedDesc").textContent = plan
    ? `План: ${plan.title} (${plan.datetime_str || "время уточняется"})`
    : "Выберите вариант ниже или отправьте идею в бот.";

  const votesBox = document.getElementById("votesBox");
  votesBox.innerHTML = "";
  const opts = state.optionsByMonth[monthNum] || [];
  if (!opts.length) {
    votesBox.innerHTML = `<div class="vote-item">Для этого месяца пока нет карточек голосования</div>`;
  } else {
    opts.forEach((o) => {
      const row = document.createElement("div");
      row.className = "vote-item";
      row.innerHTML = `<span>${o.title}</span><strong>👍 ${o.votes || 0}</strong>`;
      votesBox.appendChild(row);
    });
  }

  document.getElementById("ticketBtn").disabled = !(plan && plan.has_ticket);
}

function renderWishlist() {
  const list = state.wishlist[state.wishCat] || [];
  const box = document.getElementById("wishlistCards");
  box.innerHTML = "";
  list.forEach((item) => {
    const card = document.createElement("div");
    card.className = "wish-card";
    card.innerHTML = `<div><strong>${item.title}</strong></div><small>${item.note || ""}</small>`;
    box.appendChild(card);
  });
}

function renderAlbum() {
  const box = document.getElementById("albumGrid");
  box.innerHTML = "";
  if (!state.album.length) {
    box.innerHTML = `<div class="album-tile">Пока нет фото. Отправьте фото в разделе «📸 Альбом 2027» в боте.</div>`;
    return;
  }
  state.album.forEach((p) => {
    const tile = document.createElement("div");
    tile.className = "album-tile";
    tile.textContent = `Месяц ${p.month}: ${p.caption || "Фото"}`;
    box.appendChild(tile);
  });
}

async function syncState() {
  if (!API_BASE) return;
  try {
    const data = await api("/api/state");
    if (data.options_by_month) state.optionsByMonth = data.options_by_month;
    if (data.plans) state.plans = data.plans;
    if (data.wishlist) state.wishlist = data.wishlist;
    if (data.album) state.album = data.album;
    renderDayCard();
    renderWishlist();
    renderAlbum();
  } catch (e) {
    console.warn(e);
  }
}

document.getElementById("prevMonth").addEventListener("click", () => {
  state.month = (state.month + 11) % 12;
  renderCalendar();
});
document.getElementById("nextMonth").addEventListener("click", () => {
  state.month = (state.month + 1) % 12;
  renderCalendar();
});

document.getElementById("voteBtn").addEventListener("click", async () => {
  const monthNum = Number(state.selectedIso.slice(5, 7));
  const opts = state.optionsByMonth[monthNum] || [];
  if (!opts.length) return;
  const target = opts[0];
  if (API_BASE) {
    await api("/api/vote", { method: "POST", body: JSON.stringify({ option_id: target.id }) });
    await syncState();
  } else {
    target.votes = (target.votes || 0) + 1;
    renderDayCard();
  }
});

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.wishCat = btn.dataset.cat;
    renderWishlist();
  });
});

document.getElementById("spinBtn").addEventListener("click", () => {
  const list = state.wishlist[state.wishCat] || [];
  const box = document.getElementById("spinResult");
  box.hidden = false;
  if (!list.length) {
    box.textContent = "Список пуст";
    return;
  }
  const pick = list[Math.floor(Math.random() * list.length)];
  box.textContent = `🎲 Рулетка выбрала: ${pick.title}`;
});

const modal = document.getElementById("wishModal");
document.getElementById("addWishBtn").addEventListener("click", () => (modal.hidden = false));
document.getElementById("wishCancelBtn").addEventListener("click", () => (modal.hidden = true));
document.getElementById("wishSaveBtn").addEventListener("click", async () => {
  const title = document.getElementById("wishTitleInput").value.trim();
  const note = document.getElementById("wishNoteInput").value.trim();
  if (!title) return;
  if (API_BASE) {
    await api("/api/wishlist", {
      method: "POST",
      body: JSON.stringify({ category: state.wishCat, title, note }),
    });
    await syncState();
  } else {
    state.wishlist[state.wishCat].unshift({ title, note });
    renderWishlist();
  }
  document.getElementById("wishTitleInput").value = "";
  document.getElementById("wishNoteInput").value = "";
  modal.hidden = true;
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const v = btn.dataset.view;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".view").forEach((sec) => sec.classList.toggle("active", sec.id === `view-${v}`));
  });
});

document.getElementById("admSavePlanBtn").addEventListener("click", async () => {
  const month = Number(document.getElementById("admMonth").value);
  const title = document.getElementById("admTitle").value.trim();
  const datetime_str = document.getElementById("admDt").value.trim();
  if (!title) return;
  if (API_BASE) {
    await api("/api/admin/plan", {
      method: "POST",
      body: JSON.stringify({ month, title, datetime_str }),
    });
    await syncState();
  }
  alert("План сохранён");
});

document.getElementById("admSendBroadcastBtn").addEventListener("click", async () => {
  const text = document.getElementById("admBroadcast").value.trim();
  if (!text) return;
  if (API_BASE) {
    await api("/api/admin/broadcast", { method: "POST", body: JSON.stringify({ text }) });
  }
  alert("Рассылка отправлена");
});

document.getElementById("albumUploadHintBtn").addEventListener("click", () => {
  if (tg) tg.close();
});

updateCountdown();
renderCalendar();
renderDayCard();
renderWishlist();
renderAlbum();
syncState();
