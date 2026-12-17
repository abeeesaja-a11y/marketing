const API_URL = "api/activities.php";
const BANNER_API_URL = "api/banners.php";

const CALENDAR_START_HOUR = 7;
const CALENDAR_END_HOUR = 22;
const CALENDAR_HOUR_HEIGHT = 64;

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function startOfWeek(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const mondayOffset = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - mondayOffset);
  return result;
}
function parseLocalDate(value) {
  const [year, month, day] = String(value).split("-").map(Number);
  return new Date(year, month - 1, day);
}
function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const state = {
  activities: [],
  currentView: "dashboard",
  dashboardMonth: startOfMonth(new Date()),
  calendarDate: new Date(),
  miniCalendarMonth: startOfMonth(new Date())
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const modalBackdrop = $("#modalBackdrop");
const activityForm = $("#activityForm");
const toast = $("#toast");

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit", month: "short", year: "numeric"
  }).format(parseLocalDate(value));
}
function formatTime(value, fallback = "09:00") {
  const text = String(value || fallback);
  return text.length >= 5 ? text.slice(0, 5) : fallback;
}
function dateParts(value) {
  const date = parseLocalDate(value);
  return {
    day: new Intl.DateTimeFormat("id-ID", { day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(date),
    weekday: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date)
  };
}
function statusLabel(status) {
  return status === "completed" ? "Selesai" : "Belum selesai";
}
function statusBadge(status) {
  return `<span class="status-pill ${status === "completed" ? "completed" : "planned"}">${statusLabel(status)}</span>`;
}
function showToast(message, isError = false) {
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 3300);
}
async function loadBannerPreviews() {
  try {
    const response = await fetch(BANNER_API_URL, { headers: { Accept: "application/json" }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.ok || !Array.isArray(result.slides)) throw new Error(result.message || "Daftar banner gagal dimuat.");
    result.slides.forEach(slide => {
      const preview = $(`#bannerPreview${slide.slot}`);
      if (preview && slide.url) preview.src = slide.url;
    });
  } catch (error) {
    showToast(error.message, true);
  }
}
async function apiRequest(method = "GET", data = null, query = "") {
  const options = { method, headers: { Accept: "application/json" } };
  if (data !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(data);
  }
  const response = await fetch(`${API_URL}${query}`, options);
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Respons server tidak terbaca. Pastikan dijalankan melalui PHP/server, bukan file://.");
  }
  if (response.status === 401) {
    window.location.href = "login.php";
    throw new Error(result.message || "Sesi berakhir. Silakan masuk kembali.");
  }
  if (!response.ok || !result.ok) throw new Error(result.message || "Permintaan gagal.");
  return result;
}

async function loadActivities() {
  const query = new URLSearchParams();
  const q = $("#searchInput")?.value.trim();
  const status = $("#statusFilter")?.value;
  const from = $("#fromFilter")?.value;
  const to = $("#toFilter")?.value;
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  if (from) query.set("from", from);
  if (to) query.set("to", to);

  try {
    const result = await apiRequest("GET", null, query.size ? `?${query.toString()}` : "");
    if (!Array.isArray(result.activities)) {
      throw new Error("API berhasil merespons, tetapi properti activities bukan daftar data.");
    }
    state.activities = result.activities;
    renderAll();
  } catch (error) {
    state.activities = [];
    renderAll();
    showToast(error.message, true);
    $("#activitiesTableBody").innerHTML = `<tr><td colspan="9" class="empty-cell">Data tidak dapat dimuat. Pastikan PHP dan database sudah aktif, lalu periksa README.</td></tr>`;
    $("#recentTableBody").innerHTML = `<tr><td colspan="5" class="empty-cell">Koneksi database belum tersedia.</td></tr>`;
  }
}

function renderStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const total = state.activities.length;
  const completed = state.activities.filter(a => a.status === "completed").length;
  const upcoming = state.activities.filter(a => parseLocalDate(a.activity_date) >= today).length;
  $("#statTotal").textContent = total;
  $("#statUpcoming").textContent = upcoming;
  $("#statPlanned").textContent = total - completed;
  $("#statCompleted").textContent = completed;
}

function renderRecent() {
  const rows = [...state.activities]
    .sort((a, b) => a.activity_date.localeCompare(b.activity_date) || formatTime(a.start_time).localeCompare(formatTime(b.start_time)))
    .slice(0, 6);
  $("#recentTableBody").innerHTML = rows.length ? rows.map(a => `
    <tr>
      <td><div class="cell-title">${escapeHtml(a.activity_name)}</div><span class="cell-sub">ID #${a.id}</span></td>
      <td>${escapeHtml(a.target_school)}</td>
      <td>${formatDate(a.activity_date)}<span class="cell-sub">${formatTime(a.start_time)}–${formatTime(a.end_time, "10:00")}</span></td>
      <td>${escapeHtml(a.person_in_charge)}</td>
      <td>${statusBadge(a.status)}</td>
    </tr>`).join("") : `<tr><td colspan="5" class="empty-cell">Belum ada kegiatan. Tambahkan kegiatan pertama untuk memulai.</td></tr>`;
}

function renderActivities() {
  const rows = state.activities;
  $("#activitiesTableBody").innerHTML = rows.length ? rows.map((a, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><div class="cell-title">${escapeHtml(a.activity_name)}</div><span class="cell-sub">ID #${a.id}</span></td>
      <td>${escapeHtml(a.target_school)}</td>
      <td>${formatDate(a.activity_date)}<span class="cell-sub">${formatTime(a.start_time)}–${formatTime(a.end_time, "10:00")}</span></td>
      <td>${escapeHtml(a.person_in_charge)}</td>
      <td><button class="status-toggle" data-status-id="${a.id}" data-next-status="${a.status === "completed" ? "planned" : "completed"}" title="Klik untuk mengubah status" style="border:0;background:none;padding:0">${statusBadge(a.status)}</button></td>
      <td>${a.documentation_url ? `<a class="doc-link" href="${escapeHtml(a.documentation_url)}" target="_blank" rel="noopener noreferrer">Buka link ↗</a>` : `<span class="cell-sub">Belum ada</span>`}</td>
      <td class="note-cell">${escapeHtml(a.notes || "—")}</td>
      <td><div class="row-actions"><button class="icon-btn" data-edit-id="${a.id}" aria-label="Edit kegiatan" title="Edit">✎</button><button class="icon-btn delete" data-delete-id="${a.id}" aria-label="Hapus kegiatan" title="Hapus">×</button></div></td>
    </tr>`).join("") : `<tr><td colspan="9" class="empty-cell">Tidak ada kegiatan yang cocok dengan filter ini.</td></tr>`;
  $("#resultCount").textContent = `${rows.length} kegiatan`;
}

function renderDashboardMonthCalendar() {
  const grid = $("#dashboardMonthGrid");
  if (!grid) return;

  const month = startOfMonth(state.dashboardMonth);
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long", year: "numeric"
  }).format(month);
  $("#dashboardMonthLabel").textContent = monthLabel;

  const weekdays = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const headingCells = weekdays.map(day =>
    `<div class="dashboard-month-weekday">${day}</div>`
  ).join("");

  const todayIso = toISODate(new Date());
  const firstOffset = month.getDay(); // Minggu sebagai kolom pertama, seperti desain referensi.
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const activityByDate = new Map();
  for (const activity of state.activities) {
    if (!activity.activity_date) continue;
    if (!activityByDate.has(activity.activity_date)) activityByDate.set(activity.activity_date, []);
    activityByDate.get(activity.activity_date).push(activity);
  }

  const colors = ["blue", "rose", "amber", "teal", "purple"];
  let dayCells = "";
  for (let blank = 0; blank < firstOffset; blank++) {
    dayCells += `<div class="dashboard-month-day is-empty" aria-hidden="true"></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toISODate(new Date(month.getFullYear(), month.getMonth(), day));
    const dayActivities = (activityByDate.get(iso) || []).slice().sort((a, b) =>
      formatTime(a.start_time, "09:00").localeCompare(formatTime(b.start_time, "09:00"))
    );
    const dayClasses = [
      "dashboard-month-day",
      iso === todayIso ? "is-today" : "",
      dayActivities.length ? "has-activities" : ""
    ].filter(Boolean).join(" ");

    const visibleEvents = dayActivities.slice(0, 3).map((activity, index) => {
      const tone = activity.status === "completed" ? "green" : colors[(Number(activity.id) || index) % colors.length];
      const time = formatTime(activity.start_time, "09:00");
      const label = `${time} ${activity.activity_name} — ${activity.target_school}`;
      return `<button type="button" class="dashboard-month-event tone-${tone} ${activity.status === "completed" ? "is-completed" : ""}"
        data-dashboard-edit="${Number(activity.id)}" title="${escapeHtml(label)}" aria-label="Buka kegiatan ${escapeHtml(label)}">
        <span class="dashboard-month-event-time">${escapeHtml(time)}</span>
        <span class="dashboard-month-event-name">${escapeHtml(activity.activity_name)}</span>
      </button>`;
    }).join("");

    const more = dayActivities.length > 3
      ? `<span class="dashboard-month-more" title="Ada ${dayActivities.length - 3} kegiatan lainnya">+${dayActivities.length - 3} lainnya</span>`
      : "";

    dayCells += `<div class="${dayClasses}" data-month-day="${iso}">
      <button type="button" class="dashboard-month-date ${iso === todayIso ? "today-date" : ""}" data-dashboard-date="${iso}" aria-label="Tambah kegiatan tanggal ${escapeHtml(formatDate(iso))}">${day}</button>
      <div class="dashboard-month-events">${visibleEvents}${more}</div>
    </div>`;
  }

  const totalCells = firstOffset + daysInMonth;
  const trailing = (7 - (totalCells % 7)) % 7;
  for (let blank = 0; blank < trailing; blank++) {
    dayCells += `<div class="dashboard-month-day is-empty" aria-hidden="true"></div>`;
  }

  grid.innerHTML = headingCells + dayCells;
}

function getActivitiesOnDate(dateString) {
  return state.activities
    .filter(a => a.activity_date === dateString)
    .sort((a, b) => formatTime(a.start_time).localeCompare(formatTime(b.start_time)));
}
function timeToMinutes(value, fallback) {
  const [hours, minutes] = formatTime(value, fallback).split(":").map(Number);
  return hours * 60 + minutes;
}
function makeCalendarEvent(a, lane, laneCount, dayStartMinutes, dayEndMinutes) {
  const startMinutes = timeToMinutes(a.start_time, "09:00");
  const endMinutes = timeToMinutes(a.end_time, "10:00");
  const visibleStart = Math.max(startMinutes, dayStartMinutes);
  const visibleEnd = Math.min(Math.max(endMinutes, startMinutes + 30), dayEndMinutes);
  const top = ((visibleStart - dayStartMinutes) / 60) * CALENDAR_HOUR_HEIGHT + 3;
  const height = Math.max(34, ((visibleEnd - visibleStart) / 60) * CALENDAR_HOUR_HEIGHT - 6);
  const leftPercent = (lane / laneCount) * 100;
  const widthPercent = 100 / laneCount;
  const label = `${a.activity_name}, ${formatTime(a.start_time)} sampai ${formatTime(a.end_time, "10:00")}`;

  return `<button type="button"
      class="week-event ${a.status === "completed" ? "completed" : ""}"
      data-calendar-edit="${a.id}"
      aria-label="${escapeHtml(label)}"
      title="${escapeHtml(label)}"
      style="top:${top}px;height:${height}px;left:calc(${leftPercent}% + 3px);width:calc(${widthPercent}% - 6px);">
      <strong>${escapeHtml(a.activity_name)}</strong>
      <small>${formatTime(a.start_time)}–${formatTime(a.end_time, "10:00")}</small>
      <small>${escapeHtml(a.target_school)}</small>
      <small>PIC: ${escapeHtml(a.person_in_charge)}</small>
    </button>`;
}

function renderCalendar() {
  const calendar = $("#weekCalendar");
  if (!calendar) return;

  const firstDay = startOfWeek(state.calendarDate);
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + index);
    return date;
  });
  const todayIso = toISODate(new Date());
  const options = { day: "numeric", month: "short" };
  const rangeStart = new Intl.DateTimeFormat("id-ID", options).format(dates[0]);
  const rangeEnd = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(dates[6]);
  $("#calendarRange").textContent = `${rangeStart} – ${rangeEnd}`;

  const dayStartMinutes = CALENDAR_START_HOUR * 60;
  const dayEndMinutes = CALENDAR_END_HOUR * 60;
  const timeLabels = Array.from({ length: CALENDAR_END_HOUR - CALENDAR_START_HOUR }, (_, index) => {
    const hour = CALENDAR_START_HOUR + index;
    return `<div class="week-time-label">${String(hour).padStart(2, "0")}:00</div>`;
  }).join("");

  const headers = dates.map(date => {
    const iso = toISODate(date);
    const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date).replace(".", "");
    return `<div class="week-day-header ${iso === todayIso ? "is-today" : ""}">
      <span>${escapeHtml(weekday)}</span><strong>${date.getDate()}</strong>
    </div>`;
  }).join("");

  const columns = dates.map(date => {
    const iso = toISODate(date);
    const dayActivities = getActivitiesOnDate(iso);
    // Assign simultaneous events to side-by-side lanes so their cards stay readable.
    const lanesEnd = [];
    const positioned = dayActivities.map(activity => {
      const start = timeToMinutes(activity.start_time, "09:00");
      const end = Math.max(timeToMinutes(activity.end_time, "10:00"), start + 30);
      let lane = lanesEnd.findIndex(laneEnd => laneEnd <= start);
      if (lane === -1) lane = lanesEnd.length;
      lanesEnd[lane] = end;
      return { activity, lane };
    });
    const laneCount = Math.max(1, lanesEnd.length);
    const events = positioned.map(({ activity, lane }) =>
      makeCalendarEvent(activity, lane, laneCount, dayStartMinutes, dayEndMinutes)
    ).join("");
    const emptyLabel = dayActivities.length ? "" : `<span class="calendar-empty-day">Tidak ada kegiatan</span>`;
    return `<div class="week-day-column ${iso === todayIso ? "is-today-column" : ""}" data-date="${iso}">${emptyLabel}${events}</div>`;
  }).join("");

  calendar.style.setProperty("--calendar-hours", String(CALENDAR_END_HOUR - CALENDAR_START_HOUR));
  calendar.style.setProperty("--calendar-hour-height", `${CALENDAR_HOUR_HEIGHT}px`);
  calendar.innerHTML = `<div class="week-corner"></div>${headers}<div class="week-time-ruler">${timeLabels}</div>${columns}`;

  const count = state.activities.filter(a => a.activity_date >= toISODate(dates[0]) && a.activity_date <= toISODate(dates[6])).length;
  $("#calendarActivityCount").textContent = `${count} kegiatan minggu ini`;
}

function renderMiniCalendar() {
  const grid = $("#miniCalendarGrid");
  if (!grid) return;
  const monthDate = startOfMonth(state.miniCalendarMonth);
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(monthDate);
  $("#miniCalendarMonth").textContent = monthLabel;

  const headings = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
    .map(label => `<span class="mini-calendar-day weekday">${label}</span>`).join("");
  const offset = (monthDate.getDay() + 6) % 7;
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const selectedWeekStart = toISODate(startOfWeek(state.calendarDate));
  const todayIso = toISODate(new Date());
  const activityDates = new Set(state.activities.map(activity => activity.activity_date));
  let days = "";

  for (let blank = 0; blank < offset; blank++) days += `<span class="mini-calendar-day blank" aria-hidden="true"></span>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
    const iso = toISODate(date);
    const classes = [
      "mini-calendar-day",
      iso === todayIso ? "today" : "",
      activityDates.has(iso) ? "has-activity" : "",
      toISODate(startOfWeek(date)) === selectedWeekStart ? "selected" : ""
    ].filter(Boolean).join(" ");
    days += `<button type="button" class="${classes}" data-mini-date="${iso}" aria-label="Pilih tanggal ${escapeHtml(formatDate(iso))}">${day}</button>`;
  }
  grid.innerHTML = headings + days;
}

function renderAll() {
  // Render tiap bagian secara terpisah supaya satu komponen yang gagal
  // tidak menghentikan seluruh dashboard.
  const renderers = [
    ["statistik", renderStats],
    ["kalender bulanan dashboard", renderDashboardMonthCalendar],
    ["jadwal terbaru", renderRecent],
    ["tabel kegiatan", renderActivities],
    ["kalender mingguan", renderCalendar],
    ["kalender mini", renderMiniCalendar]
  ];

  for (const [name, render] of renderers) {
    try {
      render();
    } catch (error) {
      console.error(`Gagal merender ${name}:`, error);
      if (name === "kalender bulanan dashboard") {
        const grid = $("#dashboardMonthGrid");
        if (grid) {
          grid.innerHTML = `<p class="empty-cell calendar-error">Kalender gagal ditampilkan. Buka F12 → Console untuk melihat detail error.</p>`;
        }
      }
    }
  }
}

function setView(view) {
  state.currentView = view;
  $$(".view").forEach(el => el.classList.toggle("active", el.id === `view-${view}`));
  $$(".side-link").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  const headings = { dashboard: "Dashboard", activities: "Data Kegiatan", calendar: "Agenda Tim", banners: "Kelola Banner" };
  $("#pageHeading").textContent = headings[view] || "Dashboard";
  $("#sidebar").classList.remove("open");
}

function openModal(activity = null, initialDate = "") {
  activityForm.reset();
  $("#activityId").value = activity?.id || "";
  $("#modalTitle").textContent = activity ? "Edit kegiatan" : "Tambah kegiatan";
  $("#activityName").value = activity?.activity_name || "";
  $("#targetSchool").value = activity?.target_school || "";
  $("#activityDate").value = activity?.activity_date || initialDate || (state.currentView === "calendar" ? toISODate(state.calendarDate) : "");
  $("#startTime").value = formatTime(activity?.start_time, "09:00");
  $("#endTime").value = formatTime(activity?.end_time, "10:00");
  $("#personInCharge").value = activity?.person_in_charge || "";
  $("#activityStatus").value = activity?.status || "planned";
  $("#documentationUrl").value = activity?.documentation_url || "";
  $("#activityNotes").value = activity?.notes || "";
  modalBackdrop.hidden = false;
  document.body.style.overflow = "hidden";
  setTimeout(() => $("#activityName").focus(), 50);
}
function closeModal() {
  modalBackdrop.hidden = true;
  document.body.style.overflow = "";
}
function findActivity(id) {
  return state.activities.find(a => Number(a.id) === Number(id));
}

$$(".side-link").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
$$('.banner-upload-form').forEach(form => form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "Mengunggah…";
  try {
    const response = await fetch(`${BANNER_API_URL}?slot=${encodeURIComponent(form.dataset.slide)}`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form)
    });
    const result = await response.json();
    if (response.status === 401) {
      window.location.href = "login.php";
      throw new Error(result.message || "Sesi berakhir. Silakan masuk kembali.");
    }
    if (!response.ok || !result.ok) throw new Error(result.message || "Gambar gagal disimpan.");
    const preview = $(`#bannerPreview${form.dataset.slide}`);
    if (preview && result.slide?.url) preview.src = result.slide.url;
    form.reset();
    showToast(`Banner ${form.dataset.slide} berhasil diperbarui.`);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}));
$$("[data-goto]").forEach(button => button.addEventListener("click", () => setView(button.dataset.goto)));
$("#mobileMenu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
$("#addActivity").addEventListener("click", () => openModal());
$("#addActivityTop").addEventListener("click", () => openModal());
$("#addActivityCalendar").addEventListener("click", () => openModal());
$("#closeModal").addEventListener("click", closeModal);
$("#cancelModal").addEventListener("click", closeModal);
modalBackdrop.addEventListener("click", event => {
  if (event.target === modalBackdrop) closeModal();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !modalBackdrop.hidden) closeModal();
});

$("#dashboardMonthPrev").addEventListener("click", () => {
  state.dashboardMonth = new Date(state.dashboardMonth.getFullYear(), state.dashboardMonth.getMonth() - 1, 1);
  renderDashboardMonthCalendar();
});
$("#dashboardMonthNext").addEventListener("click", () => {
  state.dashboardMonth = new Date(state.dashboardMonth.getFullYear(), state.dashboardMonth.getMonth() + 1, 1);
  renderDashboardMonthCalendar();
});
$("#dashboardMonthToday").addEventListener("click", () => {
  state.dashboardMonth = startOfMonth(new Date());
  renderDashboardMonthCalendar();
});
$("#dashboardMonthGrid").addEventListener("click", event => {
  const activityButton = event.target.closest("[data-dashboard-edit]");
  if (activityButton) {
    const activity = findActivity(activityButton.dataset.dashboardEdit);
    if (activity) openModal(activity);
    return;
  }
  const dateButton = event.target.closest("[data-dashboard-date]");
  if (dateButton) openModal(null, dateButton.dataset.dashboardDate);
});

$("#calendarPrev").addEventListener("click", () => {
  state.calendarDate.setDate(state.calendarDate.getDate() - 7);
  state.miniCalendarMonth = startOfMonth(state.calendarDate);
  renderCalendar(); renderMiniCalendar();
});
$("#calendarNext").addEventListener("click", () => {
  state.calendarDate.setDate(state.calendarDate.getDate() + 7);
  state.miniCalendarMonth = startOfMonth(state.calendarDate);
  renderCalendar(); renderMiniCalendar();
});
$("#calendarToday").addEventListener("click", () => {
  state.calendarDate = new Date();
  state.miniCalendarMonth = startOfMonth(state.calendarDate);
  renderCalendar(); renderMiniCalendar();
});
$("#miniCalendarPrev").addEventListener("click", () => {
  state.miniCalendarMonth = new Date(state.miniCalendarMonth.getFullYear(), state.miniCalendarMonth.getMonth() - 1, 1);
  renderMiniCalendar();
});
$("#miniCalendarNext").addEventListener("click", () => {
  state.miniCalendarMonth = new Date(state.miniCalendarMonth.getFullYear(), state.miniCalendarMonth.getMonth() + 1, 1);
  renderMiniCalendar();
});
$("#miniCalendarGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-mini-date]");
  if (!button) return;
  state.calendarDate = parseLocalDate(button.dataset.miniDate);
  state.miniCalendarMonth = startOfMonth(state.calendarDate);
  renderCalendar(); renderMiniCalendar();
});
$("#weekCalendar").addEventListener("click", event => {
  const button = event.target.closest("[data-calendar-edit]");
  if (!button) return;
  const activity = findActivity(button.dataset.calendarEdit);
  if (activity) openModal(activity);
});

activityForm.addEventListener("submit", async event => {
  event.preventDefault();
  const id = $("#activityId").value;
  const startTime = $("#startTime").value;
  const endTime = $("#endTime").value;
  if (!startTime || !endTime || endTime <= startTime) {
    showToast("Jam selesai harus lebih akhir daripada jam mulai.", true);
    return;
  }

  const payload = {
    activity_name: $("#activityName").value.trim(),
    target_school: $("#targetSchool").value.trim(),
    activity_date: $("#activityDate").value,
    start_time: startTime,
    end_time: endTime,
    person_in_charge: $("#personInCharge").value.trim(),
    status: $("#activityStatus").value,
    documentation_url: $("#documentationUrl").value.trim(),
    notes: $("#activityNotes").value.trim()
  };

  const saveButton = $("#saveActivity");
  saveButton.disabled = true;
  saveButton.textContent = "Menyimpan…";
  try {
    const result = await apiRequest(id ? "PUT" : "POST", id ? { ...payload, id: Number(id) } : payload);
    closeModal();
    showToast(result.message);
    await loadActivities();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Simpan kegiatan";
  }
});

$("#activitiesTableBody").addEventListener("click", async event => {
  const edit = event.target.closest("[data-edit-id]");
  const del = event.target.closest("[data-delete-id]");
  const toggle = event.target.closest("[data-status-id]");
  if (edit) {
    const activity = findActivity(edit.dataset.editId);
    if (activity) openModal(activity);
  }
  if (del) {
    const activity = findActivity(del.dataset.deleteId);
    if (!activity || !confirm(`Hapus kegiatan "${activity.activity_name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      const result = await apiRequest("DELETE", { id: Number(activity.id) });
      showToast(result.message);
      await loadActivities();
    } catch (error) {
      showToast(error.message, true);
    }
  }
  if (toggle) {
    try {
      const result = await apiRequest("PATCH", { id: Number(toggle.dataset.statusId), status: toggle.dataset.nextStatus });
      showToast(result.message);
      await loadActivities();
    } catch (error) {
      showToast(error.message, true);
    }
  }
});

let searchTimer;
$("#searchInput").addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadActivities, 250);
});
["statusFilter", "fromFilter", "toFilter"].forEach(id => $(`#${id}`).addEventListener("change", loadActivities));
$("#resetFilters").addEventListener("click", () => {
  $("#searchInput").value = "";
  $("#statusFilter").value = "";
  $("#fromFilter").value = "";
  $("#toFilter").value = "";
  loadActivities();
});

$("#exportCsv").addEventListener("click", () => {
  const rows = state.activities;
  const columns = [
    ["No", (_, i) => i + 1],
    ["Nama Kegiatan", a => a.activity_name],
    ["Tujuan Sekolah", a => a.target_school],
    ["Tanggal", a => a.activity_date],
    ["Jam Mulai", a => formatTime(a.start_time)],
    ["Jam Selesai", a => formatTime(a.end_time, "10:00")],
    ["Penanggung Jawab", a => a.person_in_charge],
    ["Status", a => statusLabel(a.status)],
    ["Dokumentasi", a => a.documentation_url || ""],
    ["Note", a => a.notes || ""]
  ];
  const csvEscape = value => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [
    columns.map(([label]) => csvEscape(label)).join(","),
    ...rows.map((a, i) => columns.map(([, getter]) => csvEscape(getter(a, i))).join(","))
  ].join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `rekap-kegiatan-marketing-${toISODate(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Rekap CSV berhasil dibuat.");
});

$("#todayLabel").textContent = new Intl.DateTimeFormat("id-ID", {
  weekday: "short", day: "numeric", month: "short", year: "numeric"
}).format(new Date());

// Tampilkan struktur kalender segera, bahkan saat permintaan API masih berlangsung.
try {
  renderDashboardMonthCalendar();
  renderCalendar();
  renderMiniCalendar();
} catch (error) {
  console.error("Gagal menampilkan kalender awal:", error);
  const grid = $("#dashboardMonthGrid");
  if (grid) grid.innerHTML = `<p class="empty-cell calendar-error">Kalender gagal ditampilkan. Buka F12 → Console untuk melihat detail error.</p>`;
}
loadActivities();
loadBannerPreviews();

/* ===== Kelola Banner: kartu kegiatan tim di landing page ===== */
const CARD_API_URL = "api/cards.php";

function cardPhotoMarkup(card) {
  return card.image_url
    ? `<img src="${escapeHtml(card.image_url)}" alt="Foto kartu ${Number(card.slot)}">`
    : `<span>Belum ada foto unggahan.<br>Landing page memakai tampilan bawaan.</span>`;
}

function renderCardManager(cards) {
  const grid = $("#cardManagerGrid");
  if (!grid) return;
  grid.innerHTML = cards.map((card) => `
    <article class="card-edit" data-card-slot="${Number(card.slot)}">
      <h3>Kartu ${Number(card.slot)} <small>${card.customized ? "Sudah diubah" : "Isi bawaan"}</small></h3>
      <div class="card-edit-photo">${cardPhotoMarkup(card)}</div>
      <form class="card-edit-form" enctype="multipart/form-data">
        <input type="hidden" name="slot" value="${Number(card.slot)}">
        <label class="field">Ganti foto (opsional)<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
        ${card.image_url ? `<label class="card-edit-check"><input type="checkbox" name="remove_image" value="1"> Hapus foto dan kembali ke tampilan bawaan</label>` : ""}
        <div class="card-edit-row">
          <label class="field">Label kategori<input name="badge" maxlength="60" value="${escapeHtml(card.badge)}" placeholder="Mis. KUNJUNGAN SEKOLAH"></label>
          <label class="field">Tanggal / keterangan<input name="meta" maxlength="120" value="${escapeHtml(card.meta)}" placeholder="Mis. 17 Des 2026"></label>
        </div>
        <label class="field">Judul<input name="title" maxlength="200" required value="${escapeHtml(card.title)}"></label>
        <label class="field">Deskripsi<textarea name="description" maxlength="3000" rows="8">${escapeHtml(card.description)}</textarea><small class="card-count">${(card.description || "").length} / 3000 huruf. Baris baru akan ikut tampil.</small></label>
        <div class="card-edit-row">
          <label class="field">Link tombol (opsional)<input name="link_url" maxlength="2048" value="${escapeHtml(card.link_url)}" placeholder="https://... atau kosongkan"></label>
          <label class="field">Teks tombol<input name="link_label" maxlength="40" value="${escapeHtml(card.link_label)}"></label>
        </div>
        <button class="btn btn-primary" type="submit">Simpan kartu</button>
      </form>
    </article>`).join("");
}

async function loadCardManager() {
  const grid = $("#cardManagerGrid");
  if (!grid) return;
  try {
    const response = await fetch(CARD_API_URL, { headers: { Accept: "application/json" }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.ok || !Array.isArray(result.cards)) throw new Error(result.message || "Daftar kartu gagal dimuat.");
    renderCardManager(result.cards);
  } catch (error) {
    grid.innerHTML = `<p class="card-manager-loading">${escapeHtml(error.message)}</p>`;
  }
}

// Pratinjau foto langsung saat file dipilih.
document.addEventListener("change", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== "file" || !input.closest(".card-edit-form")) return;
  const photo = input.closest(".card-edit")?.querySelector(".card-edit-photo");
  const file = input.files?.[0];
  if (photo && file) photo.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Pratinjau foto baru">`;
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.classList.contains("card-edit-form")) return;
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "Menyimpan…";
  try {
    const response = await fetch(CARD_API_URL, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
    let result;
    try { result = await response.json(); } catch { throw new Error("Respons server tidak terbaca."); }
    if (response.status === 401) {
      window.location.href = "login.php";
      throw new Error(result.message || "Sesi berakhir. Silakan masuk kembali.");
    }
    if (!response.ok || !result.ok) throw new Error(result.message || "Kartu gagal disimpan.");
    showToast(`Kartu ${result.card.slot} berhasil disimpan.`);
    await loadCardManager(); // muat ulang agar foto dan label "Sudah diubah" ikut diperbarui
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
});

loadCardManager();

// Penghitung huruf deskripsi kartu.
document.addEventListener("input", (event) => {
  const area = event.target;
  if (!(area instanceof HTMLTextAreaElement) || area.name !== "description" || !area.closest(".card-edit-form")) return;
  const counter = area.parentElement.querySelector(".card-count");
  if (counter) counter.textContent = `${area.value.length} / 3000 huruf. Baris baru akan ikut tampil.`;
});


/* ===== Kelola Banner: teks bagian Tentang (Affiliate & PR) ===== */
const ABOUT_API_URL = "api/about.php";

function renderAboutManager(a) {
  const host = $("#aboutManager");
  if (!host) return;
  const v = (key) => escapeHtml(a[key] || "");
  host.innerHTML = `
    <form class="about-edit-form" id="aboutForm">
      <div class="about-edit-grid">
        <label class="field">Label kecil di atas judul<input name="label" maxlength="80" value="${v("label")}"></label>
        <div class="card-edit-row">
          <label class="field">Judul (hitam)<input name="title" maxlength="200" value="${v("title")}"></label>
          <label class="field">Judul (ungu muda)<input name="title_accent" maxlength="200" value="${v("title_accent")}"></label>
        </div>
        <label class="field field-wide">Penjelasan panjang
          <textarea name="body" maxlength="8000" rows="16">${v("body")}</textarea>
          <small class="card-count">Pisahkan paragraf dengan satu baris kosong. Awali baris dengan ## untuk membuat subjudul, misalnya: ## Program Affiliate</small>
        </label>
        <div class="card-edit-row">
          <label class="field">Label kartu cara mendaftar<input name="steps_kicker" maxlength="60" value="${v("steps_kicker")}"></label>
          <label class="field">Judul kartu cara mendaftar<input name="steps_title" maxlength="160" value="${v("steps_title")}"></label>
        </div>
        <label class="field field-wide">Langkah pendaftaran
          <textarea name="steps" maxlength="3000" rows="7">${v("steps")}</textarea>
          <small class="card-count">Satu langkah per baris. Nomor dibuat otomatis.</small>
        </label>
        <div class="about-link-group">
          <label class="field">Tombol affiliate: tulisan<input name="affiliate_label" maxlength="60" value="${v("affiliate_label")}"></label>
          <label class="field">Tombol affiliate: link formulir<input name="affiliate_url" maxlength="2048" value="${v("affiliate_url")}" placeholder="https://forms.gle/..."></label>
          <label class="field">Tombol PR: tulisan<input name="pr_label" maxlength="60" value="${v("pr_label")}"></label>
          <label class="field">Tombol PR: link formulir<input name="pr_url" maxlength="2048" value="${v("pr_url")}" placeholder="https://forms.gle/..."></label>
          <label class="field">Tombol pengumuman: tulisan<input name="announce_label" maxlength="60" value="${v("announce_label")}"></label>
          <label class="field">Tombol pengumuman: link<input name="announce_url" maxlength="2048" value="${v("announce_url")}" placeholder="https://..."></label>
        </div>
        <p class="card-count">Link yang dikosongkan: tombol tetap tampil, dan pengunjung melihat pesan bahwa tautan belum tersedia. Tombol affiliate dan pengumuman otomatis memakai link dari pengaturan lama di script.js jika ada.</p>
        <div class="card-edit-row">
          <label class="field">Label kartu kegiatan PR<input name="pr_kicker" maxlength="60" value="${v("pr_kicker")}"></label>
          <label class="field">Judul kartu kegiatan PR<input name="pr_title" maxlength="160" value="${v("pr_title")}"></label>
        </div>
        <label class="field field-wide">Daftar kegiatan PR
          <textarea name="pr_items" maxlength="3000" rows="5">${v("pr_items")}</textarea>
          <small class="card-count">Satu kegiatan per baris.</small>
        </label>
      </div>
      <button class="btn btn-primary" type="submit">Simpan teks Tentang</button>
    </form>`;
}

async function loadAboutManager() {
  const host = $("#aboutManager");
  if (!host) return;
  try {
    const response = await fetch(ABOUT_API_URL, { headers: { Accept: "application/json" }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.ok || !result.about) throw new Error(result.message || "Teks Tentang gagal dimuat.");
    renderAboutManager(result.about);
  } catch (error) {
    host.innerHTML = `<p class="card-manager-loading">${escapeHtml(error.message)}</p>`;
  }
}

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "aboutForm") return;
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "Menyimpan…";
  try {
    const response = await fetch(ABOUT_API_URL, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
    let result;
    try { result = await response.json(); } catch { throw new Error("Respons server tidak terbaca."); }
    if (response.status === 401) {
      window.location.href = "login.php";
      throw new Error(result.message || "Sesi berakhir. Silakan masuk kembali.");
    }
    if (!response.ok || !result.ok) throw new Error(result.message || "Teks gagal disimpan.");
    showToast("Teks bagian Tentang berhasil disimpan.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
});

loadAboutManager();
