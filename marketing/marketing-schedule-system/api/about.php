<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../cards-lib.php';

function aboutRespond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Landing page membaca teks Tentang secara publik.
if ($method === 'GET') aboutRespond(['ok' => true, 'about' => aboutItem()]);

if ($method !== 'POST') {
    header('Allow: GET, POST');
    aboutRespond(['ok' => false, 'message' => 'Metode tidak didukung.'], 405);
}

// Mengubah teks wajib login.
require_once __DIR__ . '/../auth.php';
requireLoginApi();

function aboutText(string $key, int $max, bool $multiline = false): string {
    $value = str_replace(["\r\n", "\r"], "\n", (string)($_POST[$key] ?? ''));
    if (!$multiline) $value = preg_replace('/\s+/', ' ', $value) ?? '';
    return mb_substr(trim($value), 0, $max);
}

$limits = [
    'label' => [80, false], 'title' => [200, false], 'title_accent' => [200, false],
    'body' => [8000, true],
    'steps_kicker' => [60, false], 'steps_title' => [160, false], 'steps' => [3000, true],
    'affiliate_label' => [60, false], 'pr_label' => [60, false], 'announce_label' => [60, false],
    'pr_kicker' => [60, false], 'pr_title' => [160, false], 'pr_items' => [3000, true],
];
$data = [];
foreach ($limits as $key => [$max, $multiline]) $data[$key] = aboutText($key, $max, $multiline);

if ($data['title'] === '' && $data['title_accent'] === '') {
    aboutRespond(['ok' => false, 'message' => 'Judul wajib diisi.'], 422);
}
foreach (['affiliate_label' => 'Daftar Program Affiliate', 'pr_label' => 'Daftar Program PR', 'announce_label' => 'Pengumuman Hasil'] as $key => $fallback) {
    if ($data[$key] === '') $data[$key] = $fallback;
}

foreach (['affiliate_url', 'pr_url', 'announce_url'] as $key) {
    $url = cardNormalizeUrl(aboutText($key, 2048));
    if (!cardIsValidUrl($url)) {
        aboutRespond(['ok' => false, 'message' => 'Link tombol tidak valid. Kosongkan jika belum ada, atau isi alamat lengkap, misalnya https://...'], 422);
    }
    $data[$key] = $url;
}

$aset = dirname(aboutConfigPath());
if (!is_dir($aset) && !mkdir($aset, 0755, true) && !is_dir($aset)) {
    aboutRespond(['ok' => false, 'message' => 'Folder aset tidak dapat dibuat.'], 500);
}
$json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if ($json === false || file_put_contents(aboutConfigPath(), $json . PHP_EOL, LOCK_EX) === false) {
    aboutRespond(['ok' => false, 'message' => 'Teks tidak berhasil disimpan. Periksa izin tulis folder aset.'], 500);
}

aboutRespond(['ok' => true, 'message' => 'Teks bagian Tentang berhasil disimpan.', 'about' => aboutItem()]);
