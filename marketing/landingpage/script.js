/*
 * KONFIGURASI LANDING PAGE
 * - Isi registrationUrl dengan link Google Form aktif.
 * - Isi announcementUrl dengan link halaman pengumuman hasil program.
 * - Ganti teks/visual setiap banner di dalam array slides.
 *
 * Saat panel admin di website teknis sudah tersedia, array `slides` ini
 * dapat diganti dengan data dari API PHP/MySQL. Saat ini konfigurasi masih
 * berada di front-end dan belum dikelola melalui database.
 */
const landingConfig = {
  registrationUrl: "", // contoh: https://forms.gle/xxxxxxxxxxxx
  announcementUrl: "", // contoh: https://domain-kampus/pengumuman-hasil
  systemUrl: "../marketing-schedule-system/"
};

const slides = [
  {
    image: "assets/images/3.png",
    eyebrow: "PROGRAM KUNJUNGAN & PROMOSI",
    titleLine1: "Kunjungan & Promosi",
    titleLine2: "Universitas Amikom Purwokerto",
    description: "Membangun kolaborasi, memperluas kesempatan, dan memperkenalkan pendidikan tinggi kepada generasi masa depan.",
    factOne: "Kunjungan dan promosi sekolah",
    factTwo: "SMA/SMK sederajat",
    factThree: "Pendaftaran dan pengumuman",
    caption: "MENGENAL KAMPUS, MEMBUKA PELUANG",
    noteTitle: "Raih masa depanmu",
    noteText: "Bersama Amikom Purwokerto",
    theme: "campus"
  },
  {
    image: "assets/images/8.png",
    eyebrow: "TEMUKAN BIDANG YANG KAMU SUKAI",
    titleLine1: "Kenali Potensi",
    titleLine2: "Pilih Program Studimu",
    description: "Jelajahi pilihan bidang teknologi, bisnis, komunikasi, hukum, dan kesehatan untuk menemukan arah belajar yang sesuai dengan minatmu.",
    factOne: "Beragam pilihan studi",
    factTwo: "Belajar sesuai minat",
    factThree: "Siapkan masa depan",
    caption: "PILIHAN STUDI UNTUK MASA DEPAN",
    noteTitle: "Mulai dari minatmu",
    noteText: "Jelajahi program studi Amikom",
    theme: "program"
  },
  {
    image: "assets/images/3.png",
    eyebrow: "INFORMASI RESMI PROGRAM",
    titleLine1: "Langkah Berikutnya",
    titleLine2: "Daftar & Pantau Pengumuman",
    description: "Akses tautan pendaftaran dan pengumuman hasil program melalui tombol resmi. Simpan halaman ini untuk memudahkan mendapatkan informasi terbaru.",
    factOne: "Tautan pendaftaran resmi",
    factTwo: "Informasi hasil seleksi",
    factThree: "Satu halaman informasi",
    caption: "INFORMASI JELAS, LANGKAH LEBIH MUDAH",
    noteTitle: "Jangan lewatkan info",
    noteText: "Cek pendaftaran dan pengumuman",
    theme: "future"
  }
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// Navigasi mobile
const menuToggle = $("#menuToggle");
const mainNav = $("#mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Tutup navigasi" : "Buka navigasi");
  });
  mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Buka navigasi");
  }));
}

// Banner/carousel


/* ===== BANNER SLIDER OTOMATIS ===== */
const hero = $(".hero");
const heroVisual = $("#heroBannerImage");
const dotsContainer = $("#sliderDots");

let activeSlide = 0;
let autoplayTimer = null;

const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)"
).matches;

function renderDots() {
  if (!dotsContainer) return;

  dotsContainer.innerHTML = slides.map((slide, index) => `
    <button
      class="slider-dot${index === activeSlide ? " is-active" : ""}"
      type="button"
      data-slide="${index}"
      aria-label="Tampilkan slide ${index + 1}"
      aria-current="${index === activeSlide ? "true" : "false"}">
    </button>
  `).join("");
}

function animateSlideContent() {
  if (reducedMotion) return;

  if (heroVisual) {
    heroVisual.classList.remove("slide-enter-right");
    void heroVisual.offsetWidth;
    heroVisual.classList.add("slide-enter-right");
  }
}

function renderSlide(index) {
  if (!slides.length) return;

  activeSlide = (index + slides.length) % slides.length;

  const slide = slides[activeSlide];

  if (heroVisual) {
    heroVisual.src = slide.image;
    heroVisual.alt = `Banner ${activeSlide + 1} promosi Universitas Amikom Purwokerto`;
  }

  const update = (selector, value) => {
    const element = $(selector);
    if (element) element.textContent = value || "";
  };

  update("#heroEyebrow", slide.eyebrow);
  update("#heroTitleLine1", slide.titleLine1);
  update("#heroTitleLine2", slide.titleLine2);
  update("#heroDescription", slide.description);
  update("#heroFactOne", slide.factOne);
  update("#heroFactTwo", slide.factTwo);
  update("#heroFactThree", slide.factThree);
  update("#visualCaption", slide.caption);
  update("#visualNoteTitle", slide.noteTitle);
  update("#visualNoteText", slide.noteText);
  update(
    "#visualNumber",
    String(activeSlide + 1).padStart(2, "0")
  );
  update(
    "#slideCounter",
    `${String(activeSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`
  );

  if (hero) {
    hero.dataset.activeSlide = String(activeSlide);
  }

  renderDots();
  animateSlideContent();
}

function stopAutoplay() {
  if (autoplayTimer) {
    window.clearInterval(autoplayTimer);
  }

  autoplayTimer = null;
}

function startAutoplay() {
  stopAutoplay();

  if (slides.length > 1) {
    autoplayTimer = window.setInterval(() => {
      renderSlide(activeSlide + 1);
    }, 6500);
  }
}

function goToSlide(index) {
  renderSlide(index);
  startAutoplay();
}

$("#slidePrev")?.addEventListener("click", () => {
  goToSlide(activeSlide - 1);
});

$("#slideNext")?.addEventListener("click", () => {
  goToSlide(activeSlide + 1);
});

dotsContainer?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-slide]");

  if (button) {
    goToSlide(Number(button.dataset.slide));
  }
});

/* Jeda hanya ketika tab browser tidak terlihat. */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopAutoplay();
  } else {
    startAutoplay();
  }
});

renderSlide(0);
startAutoplay();

// Gambar banner dapat diperbarui tim melalui menu Kelola Banner.
fetch("../marketing-schedule-system/api/banners.php", { headers: { Accept: "application/json" }, cache: "no-store" })
  .then((response) => response.ok ? response.json() : null)
  .then((result) => {
    if (!result?.ok || !Array.isArray(result.slides)) return;
    result.slides.forEach((managedSlide) => {
      const slide = slides[Number(managedSlide.slot) - 1];
      if (slide && typeof managedSlide.url === "string") slide.image = managedSlide.url;
    });
    renderSlide(activeSlide);
  })
  .catch((error) => console.warn("Gambar banner terkelola belum dapat dimuat:", error));


// Tautan pendaftaran, pengumuman, dan sistem internal.
function setupActionLink(element, url, fallbackMessage) {
  if (!element) return;
  if (typeof url === "string" && url.trim()) {
    element.href = url.trim();
    element.target = /^https?:\/\//i.test(url.trim()) ? "_blank" : "_self";
    if (element.target === "_blank") element.rel = "noopener noreferrer";
    element.classList.remove("is-unconfigured");
  } else {
    element.href = "#";
    element.classList.add("is-unconfigured");
    element.addEventListener("click", (event) => {
      event.preventDefault();
      window.alert(fallbackMessage);
    });
  }
}
setupActionLink($("#registrationLink"), landingConfig.registrationUrl,
  "Link Google Form belum diatur. Buka script.js lalu isi landingConfig.registrationUrl dengan tautan pendaftaran yang benar.");
setupActionLink($("#announcementLink"), landingConfig.announcementUrl,
  "Link pengumuman hasil belum diatur. Buka script.js lalu isi landingConfig.announcementUrl dengan tautan pengumuman resmi.");
setupActionLink($("#systemLink"), landingConfig.systemUrl, "Tautan sistem marketing belum diatur.");
setupActionLink($("#systemNavLink"), landingConfig.systemUrl, "Tautan sistem marketing belum diatur.");
$$('[data-action-link="registration"]').forEach((element) => setupActionLink(element, landingConfig.registrationUrl,
  "Link Google Form belum diatur. Isi landingConfig.registrationUrl di script.js."));
$$('[data-action-link="announcement"]').forEach((element) => setupActionLink(element, landingConfig.announcementUrl,
  "Link pengumuman hasil belum diatur. Isi landingConfig.announcementUrl di script.js."));

// Tahun footer otomatis.
const yearElement = $("#currentYear");
if (yearElement) yearElement.textContent = new Date().getFullYear();

// Menu aktif mengikuti bagian yang sedang dibuka, termasuk saat scroll manual.
const navLinks = $$(".nav-link");
function setActiveNav(targetId) {
  navLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${targetId}`;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

navLinks.forEach((link) => link.addEventListener("click", () => {
  const targetId = link.getAttribute("href")?.slice(1);
  if (targetId) setActiveNav(targetId);
}));

const navSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

if ("IntersectionObserver" in window && navSections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    const visibleSections = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visibleSections[0]) setActiveNav(visibleSections[0].target.id);
  }, {
    rootMargin: "-22% 0px -58% 0px",
    threshold: [0, 0.1, 0.25, 0.5]
  });

  navSections.forEach((section) => sectionObserver.observe(section));
}

// Animasi elemen masuk ketika scroll. Fallback untuk browser tanpa IntersectionObserver.
const revealItems = $$(".reveal, .reveal-side");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  document.documentElement.classList.add("js-ready");
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}


/* ===== Kegiatan tim marketing: kartu foto + keterangan =====
 * Isi kartu dikelola tim lewat menu Kelola Banner (sumber: api/cards.php).
 * Daftar di bawah hanya cadangan bila API tidak dapat dijangkau
 * (salinan isi bawaan di marketing-schedule-system/cards-lib.php).
 */
const fallbackCards = [
  { slot: 1, badge: "KUNJUNGAN SEKOLAH", meta: "Kegiatan rutin tim marketing", title: "Kunjungan & Sosialisasi ke Sekolah", description: "Tim marketing mendatangi SMA/SMK sederajat untuk memperkenalkan program studi, jalur pendaftaran, dan kehidupan kampus langsung kepada siswa dan guru.", link_url: "", link_label: "", image_url: null },
  { slot: 2, badge: "PAMERAN", meta: "Open booth & pameran pendidikan", title: "Pameran Pendidikan dan Open Booth", description: "Membuka booth informasi di pameran pendidikan dan acara sekolah untuk berdiskusi langsung dengan calon mahasiswa dan orang tua.", link_url: "", link_label: "", image_url: null },
  { slot: 3, badge: "WORKSHOP", meta: "Bersama siswa dan guru BK", title: "Workshop & Seminar untuk Siswa", description: "Berbagi materi kreativitas, teknologi, dan pemasaran digital yang membantu siswa mengenal minat serta arah studi setelah lulus.", link_url: "", link_label: "", image_url: null },
  { slot: 4, badge: "PUBLIC RELATIONS", meta: "Publikasi & dokumentasi", title: "Publikasi Kegiatan dan Konten Media Sosial", description: "Setiap kegiatan didokumentasikan menjadi berita, foto, dan konten media sosial agar informasi kampus mudah dijangkau banyak orang.", link_url: "", link_label: "", image_url: null },
  { slot: 5, badge: "KOLABORASI", meta: "Sekolah, alumni, dan komunitas", title: "Kolaborasi dengan Sekolah dan Alumni", description: "Membangun kerja sama berkelanjutan dengan sekolah mitra, alumni, dan komunitas untuk memperluas jangkauan informasi pendaftaran.", link_url: "", link_label: "", image_url: null },
  { slot: 6, badge: "AFFILIATE", meta: "Program duta informasi", title: "Program Affiliate Amikom Purwokerto", description: "Ajak siswa, alumni, dan relasi menjadi mitra penyebar informasi pendaftaran kampus. Keterangan cara mendaftar ada di bagian Tentang.", link_url: "#tentang", link_label: "Lihat Cara Daftar", image_url: null }
];

function isSafeCardLink(url) {
  return typeof url === "string" && /^(https?:\/\/|#|\/(?!\/))/i.test(url.trim());
}

function buildActivityCard(card, index) {
  const article = document.createElement("article");
  // Kolom kiri masuk dari kiri, kolom kanan masuk dari kanan.
  article.className = `activity-card ${index % 2 === 0 ? "from-left" : "from-right"}`;

  const photo = document.createElement("div");
  photo.className = "activity-photo";
  const image = document.createElement("img");
  image.loading = "lazy";
  if (card.image_url) {
    image.src = card.image_url;
    image.alt = card.title || "Foto kegiatan tim marketing";
  } else {
    photo.classList.add("is-placeholder", `ph-${(index % 6) + 1}`);
    image.src = "assets/images/logo.png";
    image.alt = "";
    image.addEventListener("error", () => image.remove());
  }
  if (card.image_url) {
    // Foto unggahan gagal dimuat: kembali ke tampilan bawaan, jangan tampilkan ikon rusak.
    image.addEventListener("error", () => {
      image.remove();
      photo.classList.add("is-placeholder", `ph-${(index % 6) + 1}`);
    });
  }
  photo.appendChild(image);
  if (card.badge) {
    const badge = document.createElement("span");
    badge.className = "activity-badge";
    badge.textContent = card.badge;
    photo.appendChild(badge);
  }
  article.appendChild(photo);

  const body = document.createElement("div");
  body.className = "activity-body";
  if (card.meta) {
    const meta = document.createElement("p");
    meta.className = "activity-meta";
    meta.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3"/></svg>';
    meta.appendChild(document.createTextNode(card.meta));
    body.appendChild(meta);
  }
  const title = document.createElement("h3");
  title.textContent = card.title || "";
  body.appendChild(title);
  if (card.description) {
    const desc = document.createElement("p");
    desc.className = "activity-desc";
    desc.textContent = card.description;
    body.appendChild(desc);
  }
  const actions = document.createElement("div");
  actions.className = "activity-actions";
  const more = document.createElement("button");
  more.type = "button";
  more.className = "activity-more";
  more.hidden = true;
  more.textContent = "Baca Selengkapnya →";
  more.addEventListener("click", () => {
    const desc = body.querySelector(".activity-desc");
    if (!desc) return;
    const open = desc.classList.toggle("is-expanded");
    more.textContent = open ? "Tutup ↑" : "Baca Selengkapnya →";
    more.setAttribute("aria-expanded", String(open));
  });
  actions.appendChild(more);
  body.appendChild(actions);
  if (isSafeCardLink(card.link_url)) {
    const link = document.createElement("a");
    link.className = "activity-link";
    link.href = card.link_url.trim();
    if (/^https?:\/\//i.test(link.href) && !link.href.startsWith(window.location.origin)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    link.textContent = `${card.link_label || "Buka tautan"} →`;
    actions.appendChild(link);
  }
  article.appendChild(body);
  return article;
}

function renderActivityCards(cards) {
  const grid = $("#activityGrid");
  if (!grid) return;
  grid.replaceChildren(...cards.map(buildActivityCard));
  const items = $$(".activity-card");
  const updateMoreButtons = () => items.forEach((item) => {
    const desc = item.querySelector(".activity-desc");
    const more = item.querySelector(".activity-more");
    if (!desc || !more) return;
    more.hidden = !desc.classList.contains("is-expanded") && desc.scrollHeight <= desc.clientHeight + 1;
  });
  updateMoreButtons();
  if (document.fonts?.ready) document.fonts.ready.then(updateMoreButtons);
  window.addEventListener("resize", updateMoreButtons);
  if ("IntersectionObserver" in window) {
    const cardObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((item) => cardObserver.observe(item));
  } else {
    items.forEach((item) => item.classList.add("is-visible"));
  }
}

fetch("../marketing-schedule-system/api/cards.php", { headers: { Accept: "application/json" }, cache: "no-store" })
  .then((response) => response.ok ? response.json() : null)
  .then((result) => renderActivityCards(result?.ok && Array.isArray(result.cards) && result.cards.length ? result.cards : fallbackCards))
  .catch(() => renderActivityCards(fallbackCards));


/* ===== Bagian Tentang (Affiliate & PR) =====
 * Teks dan tautan tombol dikelola tim lewat menu Kelola Banner (sumber: api/about.php).
 * Isi yang sudah tertulis di index.html dipakai bila API tidak dapat dijangkau.
 */
const aboutLinkMessage = "Tautan ini belum tersedia. Silakan hubungi tim marketing Amikom Purwokerto.";

function applyAboutLinks(about) {
  setupActionLink($("#aboutAffiliateBtn"), about?.affiliate_url || landingConfig.registrationUrl, aboutLinkMessage);
  setupActionLink($("#aboutPrBtn"), about?.pr_url || "", aboutLinkMessage);
  setupActionLink($("#aboutAnnounceBtn"), about?.announce_url || landingConfig.announcementUrl, aboutLinkMessage);
}

function renderAbout(about) {
  const setText = (selector, value) => { const el = $(selector); if (el && typeof value === "string") el.textContent = value; };
  const lines = (value) => String(value || "").split("\n").map((line) => line.trim()).filter(Boolean);

  setText("#aboutLabel", about.label);
  const title = $("#aboutTitle");
  if (title) {
    const accent = document.createElement("span");
    accent.textContent = about.title_accent || "";
    title.replaceChildren(document.createTextNode(`${about.title || ""} `), accent);
  }

  // Penjelasan panjang: paragraf dipisah baris kosong, baris berawalan "## " menjadi subjudul.
  const body = $("#aboutBody");
  if (body) {
    const nodes = [];
    String(about.body || "").replace(/\r/g, "").split(/\n\s*\n/).forEach((block) => {
      block.split("\n").forEach((line) => {
        const text = line.trim();
        if (!text) return;
        const node = document.createElement(text.startsWith("## ") ? "h3" : "p");
        if (node.tagName === "H3") node.className = "about-sub";
        node.textContent = text.startsWith("## ") ? text.slice(3) : text;
        nodes.push(node);
      });
    });
    if (nodes.length) body.replaceChildren(...nodes);
  }

  setText("#stepsKicker", about.steps_kicker);
  setText("#stepsTitle", about.steps_title);
  const steps = $("#aboutSteps");
  if (steps && lines(about.steps).length) {
    steps.replaceChildren(...lines(about.steps).map((text, i) => {
      const li = document.createElement("li");
      const num = document.createElement("span");
      num.textContent = String(i + 1);
      const p = document.createElement("p");
      p.textContent = text;
      li.append(num, p);
      return li;
    }));
  }
  setText("#aboutAffiliateLabel", about.affiliate_label);
  setText("#aboutPrLabel", about.pr_label);
  setText("#aboutAnnounceLabel", about.announce_label);

  setText("#prKicker", about.pr_kicker);
  setText("#prTitle", about.pr_title);
  const prList = $("#prList");
  if (prList && lines(about.pr_items).length) {
    prList.replaceChildren(...lines(about.pr_items).map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }));
  }
}

fetch("../marketing-schedule-system/api/about.php", { headers: { Accept: "application/json" }, cache: "no-store" })
  .then((response) => response.ok ? response.json() : null)
  .then((result) => {
    if (result?.ok && result.about) {
      renderAbout(result.about);
      applyAboutLinks(result.about);
    } else {
      applyAboutLinks(null);
    }
  })
  .catch(() => applyAboutLinks(null));
