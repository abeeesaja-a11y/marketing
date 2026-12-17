<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
requireLoginPage();

// Lokasi landing page berbeda antara struktur repo dan hosting; deteksi otomatis.
if (is_file(__DIR__ . '/../index.html')) {          // hosting: landing page di folder induk
    $landingUrl = '../';
    $assetsUrl = '../assets/images/';
} elseif (is_file(__DIR__ . '/../landingpage/index.html')) { // struktur repo GitHub
    $landingUrl = '../landingpage/';
    $assetsUrl = '../assets/images/';
} else {
    $landingUrl = '../';
    $assetsUrl = '../assets/images/';
}
?><!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="Sistem pengelolaan jadwal kunjungan tim marketing.">
  <title>Marketing Workspace | Jadwal Kunjungan</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css?v=marketing-about-1">
</head>
<body>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#dashboard">
        <span class="brand-logo"><img src="aset/logo.png" alt="Logo"></span>
        <span class="brand-text"><strong>Marketing</strong><small>WORKSPACE</small></span>
      </a>
      <div class="side-label">MENU UTAMA</div>
      <nav class="side-nav" aria-label="Menu utama">
        <button class="side-link active" data-view="dashboard"><span class="side-icon">▦</span> Dashboard</button>
        <button class="side-link" data-view="activities"><span class="side-icon">▤</span> Data Kegiatan</button>
        <button class="side-link" data-view="calendar"><span class="side-icon">▦</span> Agenda Tim</button>
        <button class="side-link" data-view="banners"><span class="side-icon">▧</span> Kelola Banner</button>
      </nav>
      <div class="sidebar-bottom"><span class="status-dot"></span> Workspace tim marketing</div>
    </aside>

    <main class="main-area">
      <header class="topbar">
        <button class="mobile-menu" id="mobileMenu" aria-label="Buka menu">☰</button>
        <div class="breadcrumb"><span>Workspace</span><b>/</b><strong id="pageHeading">Dashboard</strong></div>
        <div class="topbar-right">
          <a class="btn btn-outline landing-return" href="<?= htmlspecialchars($landingUrl, ENT_QUOTES, 'UTF-8') ?>">&larr; Kembali ke web event</a>
          <form method="post" action="logout.php" style="margin:0"><input type="hidden" name="csrf" value="<?= htmlspecialchars(authCsrf(), ENT_QUOTES, 'UTF-8') ?>"><button class="btn btn-outline landing-return" type="submit">Keluar</button></form>
          <span class="today-label" id="todayLabel">Hari ini</span>
          <div class="avatar" title="Tim Marketing">MK</div>
        </div>
      </header>

      <div class="page-content">
        <section class="view active" id="view-dashboard">
          <div class="page-heading-row">
            <div><p class="eyebrow">RINGKASAN TIM</p><h1>Dashboard</h1><p class="subheading">Pantau agenda kunjungan dan perkembangan kegiatan tim.</p></div>
            <button class="btn btn-primary" id="addActivityTop"><span>＋</span> Tambah kegiatan</button>
          </div>

          <div class="stat-grid">
            <article class="stat-card"><div class="stat-top"><span>Total kegiatan</span><span class="stat-icon purple">▤</span></div><strong id="statTotal">—</strong><small>Seluruh data kegiatan</small></article>
            <article class="stat-card"><div class="stat-top"><span>Jadwal mendatang</span><span class="stat-icon gold">◷</span></div><strong id="statUpcoming">—</strong><small>Hari ini dan seterusnya</small></article>
            <article class="stat-card"><div class="stat-top"><span>Belum selesai</span><span class="stat-icon orange">○</span></div><strong id="statPlanned">—</strong><small>Perlu ditindaklanjuti</small></article>
            <article class="stat-card"><div class="stat-top"><span>Selesai</span><span class="stat-icon green">✓</span></div><strong id="statCompleted">—</strong><small>Kegiatan telah dituntaskan</small></article>
          </div>

          <section class="panel dashboard-month-panel">
            <div class="panel-heading dashboard-month-heading">
              <div>
                <h2>Kalender kegiatan</h2>
                <p>Ringkasan kegiatan per tanggal. Pilih kartu kegiatan untuk melihat atau mengubah detailnya.</p>
              </div>
              <div class="dashboard-month-controls" aria-label="Navigasi kalender bulanan">
                <button type="button" class="month-nav-btn" id="dashboardMonthPrev" aria-label="Bulan sebelumnya">‹</button>
                <strong id="dashboardMonthLabel">Memuat bulan…</strong>
                <button type="button" class="month-nav-btn" id="dashboardMonthNext" aria-label="Bulan berikutnya">›</button>
                <button type="button" class="btn btn-light month-today-btn" id="dashboardMonthToday">Hari ini</button>
              </div>
            </div>
            <div class="dashboard-month-scroll">
              <div class="dashboard-month-grid" id="dashboardMonthGrid">
                <p class="empty-cell">Memuat kalender…</p>
              </div>
            </div>
            <div class="dashboard-month-footer">
              <div class="month-legend-item"><span class="month-legend-dot planned"></span>Belum selesai</div>
              <div class="month-legend-item"><span class="month-legend-dot completed"></span>Selesai</div>
              <span class="month-calendar-hint">Pilih tanggal untuk menambahkan kegiatan</span>
            </div>
          </section>

          <section class="panel dashboard-recent-panel">
            <div class="panel-heading"><div><h2>Jadwal kegiatan tim</h2><p>Agenda terbaru dan kegiatan yang akan datang.</p></div><button class="text-button" data-goto="activities">Lihat semua →</button></div>
            <div class="table-wrap"><table><thead><tr><th>KEGIATAN</th><th>TUJUAN SEKOLAH</th><th>TANGGAL</th><th>PENANGGUNG JAWAB</th><th>STATUS</th></tr></thead><tbody id="recentTableBody"><tr><td colspan="5" class="empty-cell">Memuat data…</td></tr></tbody></table></div>
          </section>
        </section>

        <section class="view" id="view-activities">
          <div class="page-heading-row">
            <div><p class="eyebrow">DATABASE KEGIATAN</p><h1>Data Kegiatan</h1><p class="subheading">Tambah, cari, ubah, dan pantau jadwal kunjungan seluruh tim.</p></div>
            <div class="heading-actions"><button class="btn btn-outline" id="exportCsv">↓ Ekspor CSV</button><button class="btn btn-primary" id="addActivity">＋ Tambah kegiatan</button></div>
          </div>
          <section class="panel">
            <div class="toolbar">
              <label class="search-box"><span>⌕</span><input id="searchInput" type="search" placeholder="Cari kegiatan, sekolah, PIC…"></label>
              <select id="statusFilter" aria-label="Filter status"><option value="">Semua status</option><option value="planned">Belum selesai</option><option value="completed">Selesai</option></select>
              <input id="fromFilter" type="date" aria-label="Tanggal mulai" title="Tanggal mulai">
              <input id="toFilter" type="date" aria-label="Tanggal akhir" title="Tanggal akhir">
              <button class="btn btn-light" id="resetFilters">Reset</button>
            </div>
            <div class="table-wrap"><table class="activity-table"><thead><tr><th>NO.</th><th>NAMA KEGIATAN</th><th>TUJUAN SEKOLAH</th><th>TANGGAL</th><th>PIC</th><th>STATUS</th><th>DOKUMENTASI</th><th>NOTE</th><th>AKSI</th></tr></thead><tbody id="activitiesTableBody"><tr><td colspan="9" class="empty-cell">Memuat data…</td></tr></tbody></table></div>
            <div class="table-footer"><span id="resultCount">0 kegiatan</span><span>Status perubahan tersimpan ke database bersama.</span></div>
          </section>
        </section>

        <section class="view" id="view-calendar">
          <div class="page-heading-row">
            <div><p class="eyebrow">AGENDA BERSAMA</p><h1>Agenda Tim</h1><p class="subheading">Pantau jadwal kunjungan seluruh tim dalam tampilan kalender mingguan.</p></div>
            <button class="btn btn-primary" id="addActivityCalendar">＋ Tambah kegiatan</button>
          </div>
          <section class="panel calendar-panel">
            <div class="calendar-toolbar">
              <div class="calendar-navigation">
                <button class="calendar-nav-btn" id="calendarPrev" aria-label="Minggu sebelumnya">‹</button>
                <button class="btn btn-light" id="calendarToday">Hari ini</button>
                <button class="calendar-nav-btn" id="calendarNext" aria-label="Minggu berikutnya">›</button>
                <h2 id="calendarRange">Memuat tanggal…</h2>
              </div>
              <div class="calendar-actions"><span class="calendar-mode">Mingguan</span></div>
            </div>
            <div class="calendar-layout">
              <aside class="calendar-sidebar">
                <div class="mini-calendar">
                  <div class="mini-calendar-header">
                    <strong id="miniCalendarMonth">Bulan</strong>
                    <div><button id="miniCalendarPrev" aria-label="Bulan sebelumnya">‹</button><button id="miniCalendarNext" aria-label="Bulan berikutnya">›</button></div>
                  </div>
                  <div class="mini-calendar-grid" id="miniCalendarGrid"></div>
                </div>
                <div class="calendar-legend">
                  <h3>Keterangan</h3>
                  <div><span class="legend-dot planned-dot"></span> Belum selesai</div>
                  <div><span class="legend-dot completed-dot"></span> Selesai</div>
                </div>
              </aside>
              <div class="calendar-main">
                <div class="week-calendar-scroll"><div class="week-calendar" id="weekCalendar"><div class="week-calendar-loading">Memuat jadwal kegiatan…</div></div></div>
                <div class="calendar-footer"><span id="calendarActivityCount">0 kegiatan minggu ini</span><span>Klik kartu untuk melihat atau mengubah kegiatan</span></div>
              </div>
            </div>
          </section>
        </section>

        <section class="view" id="view-banners">
          <div class="page-heading-row">
            <div><p class="eyebrow">KONTEN LANDING PAGE</p><h1>Kelola Banner</h1><p class="subheading">Ganti gambar banner dan kartu kegiatan tim di web event tanpa mengubah kode.</p></div>
          </div>
          <section class="panel banner-manager-panel">
            <div class="panel-heading"><div><h2>Gambar banner landing page</h2><p>Pilih gambar baru untuk salah satu slide, lalu tekan Simpan gambar.</p></div></div>
            <div class="banner-manager-grid">
              <article class="banner-manager-card"><div class="banner-preview-wrap"><img id="bannerPreview1" src="<?= htmlspecialchars($assetsUrl, ENT_QUOTES, 'UTF-8') ?>3.png" alt="Pratinjau banner 1"></div><h3>Banner 1</h3><form class="banner-upload-form" data-slide="1"><label class="field">Pilih gambar<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required></label><button class="btn btn-primary" type="submit">Simpan gambar</button></form></article>
              <article class="banner-manager-card"><div class="banner-preview-wrap"><img id="bannerPreview2" src="<?= htmlspecialchars($assetsUrl, ENT_QUOTES, 'UTF-8') ?>8.png" alt="Pratinjau banner 2"></div><h3>Banner 2</h3><form class="banner-upload-form" data-slide="2"><label class="field">Pilih gambar<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required></label><button class="btn btn-primary" type="submit">Simpan gambar</button></form></article>
              <article class="banner-manager-card"><div class="banner-preview-wrap"><img id="bannerPreview3" src="<?= htmlspecialchars($assetsUrl, ENT_QUOTES, 'UTF-8') ?>3.png" alt="Pratinjau banner 3"></div><h3>Banner 3</h3><form class="banner-upload-form" data-slide="3"><label class="field">Pilih gambar<input type="file" name="image" accept="image/png,image/jpeg,image/webp" required></label><button class="btn btn-primary" type="submit">Simpan gambar</button></form></article>
            </div>
            <p class="banner-manager-help">Format yang didukung: JPG, PNG, atau WebP. Ukuran maksimal 10 MB per gambar.</p>
          </section>
          <section class="panel card-manager-panel">
            <div class="panel-heading"><div><h2>Kartu kegiatan tim di landing page</h2><p>Ganti foto, judul, tanggal/keterangan, dan deskripsi kartu kegiatan. Tekan Simpan kartu pada kartu yang diubah.</p></div></div>
            <div class="card-manager-grid" id="cardManagerGrid"><p class="card-manager-loading">Memuat kartu…</p></div>
            <p class="banner-manager-help">Foto: JPG, PNG, atau WebP, maksimal 5 MB. Tanpa foto, kartu memakai tampilan bawaan. Kolom link boleh dikosongkan, dan tombolnya otomatis tidak tampil.</p>
          </section>
          <section class="panel about-manager-panel">
            <div class="panel-heading"><div><h2>Teks bagian Tentang (Affiliate &amp; PR)</h2><p>Ubah penjelasan, cara mendaftar, daftar kegiatan PR, dan tautan tiga tombol di landing page.</p></div></div>
            <div id="aboutManager"><p class="card-manager-loading">Memuat teks…</p></div>
          </section>
        </section>
      </div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>
    </main>
  </div>

  <div class="modal-backdrop" id="modalBackdrop" hidden>
    <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
      <div class="modal-header"><div><p class="eyebrow">FORM KEGIATAN</p><h2 id="modalTitle">Tambah kegiatan</h2></div><button class="modal-close" id="closeModal" aria-label="Tutup">×</button></div>
      <form id="activityForm">
        <input type="hidden" id="activityId">
        <div class="form-grid">
          <label class="field field-wide">Nama kegiatan <span>*</span><input id="activityName" list="activityNameOptions" maxlength="180" required placeholder="Pilih atau ketik nama kegiatan"><datalist id="activityNameOptions"><option value="Kampus Expo"><option value="Sosialisasi"><option value="Kampus Visit"><option value="Event"><option value="Bagi Brosur"><option value="Pasang Banner"><option value="Guest Lecturer"></datalist></label>
          <label class="field">Tujuan sekolah <span>*</span><input id="targetSchool" maxlength="180" required placeholder="Nama sekolah/instansi"></label>
          <label class="field">Tanggal kegiatan <span>*</span><input id="activityDate" type="date" required></label>
          <label class="field">Jam keberangkatan <span>*</span><input id="startTime" type="time" value="09:00" required></label>
          <label class="field">Jam selesai <span>*</span><input id="endTime" type="time" value="10:00" required></label>
          <label class="field">Penanggung jawab (PIC) <span>*</span><input id="personInCharge" maxlength="120" required placeholder="Nama staf marketing"></label>
          <label class="field">Status kegiatan<select id="activityStatus"><option value="planned">Belum selesai</option><option value="completed">Selesai</option></select></label>
          <label class="field field-wide">Link dokumentasi (opsional)<input id="documentationUrl" type="text" inputmode="url" maxlength="2048" placeholder="Boleh dikosongkan. Contoh: https://drive.google.com/..."></label>
          <label class="field field-wide">Note / catatan<textarea id="activityNotes" rows="3" maxlength="10000" placeholder="Catatan persiapan, hasil kunjungan, tindak lanjut…"></textarea></label>
        </div>
        <div class="form-footnote"><span>*</span> Wajib diisi. Data akan tersimpan di database tim.</div>
        <div class="modal-actions"><button type="button" class="btn btn-outline" id="cancelModal">Batal</button><button type="submit" class="btn btn-primary" id="saveActivity">Simpan kegiatan</button></div>
      </form>
    </section>
  </div>
  <script src="app.js?v=marketing-about-1"></script>
</body>
</html>
