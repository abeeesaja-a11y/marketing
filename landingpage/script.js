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
