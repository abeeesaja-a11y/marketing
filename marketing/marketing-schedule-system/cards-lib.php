<?php
declare(strict_types=1);

/*
 * Data kartu kegiatan tim marketing di landing page.
 * File ini hanya berisi fungsi (tanpa output). Dipakai oleh api/cards.php
 * (landing page membaca, menu Kelola Banner menyimpan).
 * Isi yang diubah tim disimpan di aset/card-config.json,
 * foto yang diunggah disimpan di aset/cards/.
 */

const CARD_SLOTS = [1, 2, 3, 4, 5, 6];
const CARD_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Isi awal kartu. Ubah lewat menu Kelola Banner, tanpa menyentuh kode. */
function cardDefaults(): array {
    return [
        1 => [
            'badge' => 'KUNJUNGAN SEKOLAH',
            'meta' => 'Kegiatan rutin tim marketing',
            'title' => 'Kunjungan & Sosialisasi ke Sekolah',
            'description' => 'Tim marketing mendatangi SMA/SMK sederajat untuk memperkenalkan program studi, jalur pendaftaran, dan kehidupan kampus langsung kepada siswa dan guru.',
            'link_url' => '',
            'link_label' => 'Baca Selengkapnya',
        ],
        2 => [
            'badge' => 'PAMERAN',
            'meta' => 'Open booth & pameran pendidikan',
            'title' => 'Pameran Pendidikan dan Open Booth',
            'description' => 'Membuka booth informasi di pameran pendidikan dan acara sekolah untuk berdiskusi langsung dengan calon mahasiswa dan orang tua.',
            'link_url' => '',
            'link_label' => 'Baca Selengkapnya',
        ],
        3 => [
            'badge' => 'WORKSHOP',
            'meta' => 'Bersama siswa dan guru BK',
            'title' => 'Workshop & Seminar untuk Siswa',
            'description' => 'Berbagi materi kreativitas, teknologi, dan pemasaran digital yang membantu siswa mengenal minat serta arah studi setelah lulus.',
            'link_url' => '',
            'link_label' => 'Baca Selengkapnya',
        ],
        4 => [
            'badge' => 'PUBLIC RELATIONS',
            'meta' => 'Publikasi & dokumentasi',
            'title' => 'Publikasi Kegiatan dan Konten Media Sosial',
            'description' => 'Setiap kegiatan didokumentasikan menjadi berita, foto, dan konten media sosial agar informasi kampus mudah dijangkau banyak orang.',
            'link_url' => '',
            'link_label' => 'Baca Selengkapnya',
        ],
        5 => [
            'badge' => 'KOLABORASI',
            'meta' => 'Sekolah, alumni, dan komunitas',
            'title' => 'Kolaborasi dengan Sekolah dan Alumni',
            'description' => 'Membangun kerja sama berkelanjutan dengan sekolah mitra, alumni, dan komunitas untuk memperluas jangkauan informasi pendaftaran.',
            'link_url' => '',
            'link_label' => 'Baca Selengkapnya',
        ],
        6 => [
            'badge' => 'AFFILIATE',
            'meta' => 'Program duta informasi',
            'title' => 'Program Affiliate Amikom Purwokerto',
            'description' => 'Ajak siswa, alumni, dan relasi menjadi mitra penyebar informasi pendaftaran kampus. Keterangan cara mendaftar ada di bagian Tentang.',
            'link_url' => '#tentang',
            'link_label' => 'Lihat Cara Daftar',
        ],
    ];
}

function cardConfigPath(): string {
    return __DIR__ . '/aset/card-config.json';
}

function cardImageDir(): string {
    return __DIR__ . '/aset/cards';
}

function cardImageNamePattern(int $slot): string {
    return '/^card-' . $slot . '-[a-f0-9]{16}\.(png|jpg|webp)$/';
}

function cardReadConfig(): array {
    $path = cardConfigPath();
    $data = is_file($path) ? json_decode((string)file_get_contents($path), true) : [];
    return is_array($data) ? $data : [];
}

/**
 * Daftar kartu (urut slot) yang sudah digabung dengan isi bawaan.
 * $baseUrl: alamat folder marketing-schedule-system dari root situs, mis. "/marketing-schedule-system".
 * image_url bernilai null jika belum ada foto unggahan; landing page lalu memakai tampilan bawaan.
 */
function cardItems(string $baseUrl): array {
    $config = cardReadConfig();
    $items = [];
    foreach (cardDefaults() as $slot => $defaults) {
        $saved = is_array($config[(string)$slot] ?? null) ? $config[(string)$slot] : [];
        $item = ['slot' => $slot, 'customized' => $saved !== []];
        foreach ($defaults as $key => $value) {
            $item[$key] = (array_key_exists($key, $saved) && is_string($saved[$key])) ? $saved[$key] : $value;
        }

        $item['image_url'] = null;
        $file = $saved['image'] ?? '';
        if (is_string($file) && preg_match(cardImageNamePattern($slot), $file)) {
            $diskPath = cardImageDir() . '/' . $file;
            if (is_file($diskPath)) {
                $item['image_url'] = rtrim($baseUrl, '/') . '/aset/cards/' . rawurlencode($file) . '?v=' . filemtime($diskPath);
            }
        }
        $items[] = $item;
    }
    return $items;
}

/** Link boleh kosong. Alamat tanpa http(s):// otomatis diberi https://. */
function cardNormalizeUrl(string $url): string {
    $url = trim($url);
    if ($url === '') return '';
    if (preg_match('~^(#|/(?!/))~', $url)) return $url; // tautan internal, mis. #tentang
    if (!preg_match('~^[a-z][a-z0-9+.-]*://~i', $url)) $url = 'https://' . $url;
    return $url;
}

function cardIsValidUrl(string $url): bool {
    if ($url === '' || preg_match('~^(#|/(?!/))[^\s]*$~', $url)) return true;
    if (!filter_var($url, FILTER_VALIDATE_URL)) return false;
    return in_array(strtolower((string)parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true);
}

/* ===== Teks bagian "Tentang" (Affiliate & PR) di landing page ===== */

function aboutDefaults(): array {
    return [
        'label' => 'AFFILIATE & PUBLIC RELATIONS',
        'title' => 'Jadi bagian dari',
        'title_accent' => 'duta informasi Amikom.',
        'body' => "Universitas Amikom Purwokerto menjalankan kegiatan komunikasi dan promosi secara terpadu: kunjungan langsung ke sekolah, publikasi di media, pengelolaan media sosial, dan program kemitraan yang melibatkan siswa, alumni, serta masyarakat. Semuanya bertujuan sama, yaitu membuat informasi kampus mudah ditemukan dan mudah dipahami oleh calon mahasiswa maupun orang tua.\n\n"
            . "## Ilmu Komunikasi dan Public Relations\n"
            . "Ilmu komunikasi mempelajari bagaimana pesan disusun, disampaikan, dan diterima oleh khalayak. Di bidang public relations (PR), ilmu itu dipakai untuk membangun hubungan baik antara institusi dengan sekolah, alumni, media, dan masyarakat.\n\n"
            . "Kegiatan PR di Amikom Purwokerto meliputi penulisan berita dan siaran pers, liputan serta dokumentasi acara, pengelolaan konten media sosial, penyusunan materi promosi, dan menjaga komunikasi dengan sekolah mitra.\n\n"
            . "## Program Affiliate\n"
            . "Program affiliate mengajak siswa, alumni, guru, dan relasi untuk ikut menyebarkan informasi pendaftaran Universitas Amikom Purwokerto melalui jaringan masing-masing. Affiliate cukup bersedia membagikan informasi yang akurat dan mengikuti arahan dari tim marketing, sehingga informasi program studi, jalur pendaftaran, dan kegiatan kampus sampai ke lebih banyak orang.\n\n"
            . "Ketentuan lengkap program, seperti syarat dan bentuk dukungan untuk affiliate, dijelaskan oleh tim marketing saat pendaftaran.",
        'steps_kicker' => 'PENDAFTARAN',
        'steps_title' => 'Cara mendaftar program affiliate dan PR',
        'steps' => "Pilih program yang ingin diikuti, affiliate atau program PR, lalu tekan tombol daftarnya di kartu ini.\nIsi formulir dengan data diri serta asal sekolah atau instansi.\nTim marketing meninjau pendaftaranmu dan menghubungi lewat kontak yang kamu isi.\nSetelah disetujui, kamu mendapat arahan dan materi untuk membagikan informasi kampus.\nPantau hasilnya lewat tombol Pengumuman Hasil.",
        'affiliate_label' => 'Daftar Program Affiliate',
        'affiliate_url' => '',
        'pr_label' => 'Daftar Program PR',
        'pr_url' => '',
        'announce_label' => 'Pengumuman Hasil',
        'announce_url' => '',
        'pr_kicker' => 'PUBLIC RELATIONS',
        'pr_title' => 'Kegiatan PR yang kami jalankan',
        'pr_items' => "Publikasi berita dan liputan kegiatan kampus.\nPengelolaan konten dan informasi di Instagram pr.amikompwt.\nDokumentasi kunjungan sekolah, pameran, dan workshop.\nKerja sama dengan sekolah, alumni, komunitas, dan media.",
    ];
}

function aboutConfigPath(): string {
    return __DIR__ . '/aset/about-config.json';
}

/** Isi bagian Tentang: isi bawaan yang ditimpa isian tim (jika ada). */
function aboutItem(): array {
    $path = aboutConfigPath();
    $saved = is_file($path) ? json_decode((string)file_get_contents($path), true) : [];
    if (!is_array($saved)) $saved = [];
    $item = ['customized' => $saved !== []];
    foreach (aboutDefaults() as $key => $value) {
        $item[$key] = (array_key_exists($key, $saved) && is_string($saved[$key])) ? $saved[$key] : $value;
    }
    return $item;
}
