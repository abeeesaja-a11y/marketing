<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const BANNER_DEFAULTS = [1 => '3.png', 2 => '8.png', 3 => '3.png'];

function bannerRespond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function defaultBannerUrl(int $slot): string {
    $filename = BANNER_DEFAULTS[$slot];
    $documentRoot = rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
    $candidates = [
        'assets/images/' . $filename,
        'event-landing-page/assets/images/' . $filename,
    ];

    foreach ($candidates as $relativePath) {
        $diskPath = $documentRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
        if ($documentRoot !== '' && is_file($diskPath)) return '/' . $relativePath;
    }

    // Hosting screenshot layout: landing page and assets/ are directly in htdocs.
    return '/assets/images/' . $filename;
}

function bannerSlides(): array {
    $configPath = __DIR__ . '/../aset/banner-config.json';
    $config = is_file($configPath) ? json_decode((string)file_get_contents($configPath), true) : [];
    if (!is_array($config)) $config = [];

    $slides = [];
    foreach (BANNER_DEFAULTS as $slot => $_filename) {
        $filename = $config[(string)$slot] ?? '';
        if (is_string($filename) && preg_match('/^slide-' . $slot . '-[a-f0-9]{16}\.(png|jpg|webp)$/', $filename)) {
            $filePath = __DIR__ . '/../aset/banners/' . $filename;
            if (is_file($filePath)) {
                $slides[] = [
                    'slot' => $slot,
                    'url' => rtrim(dirname(dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/marketing-schedule-system/api/banners.php'))), '/') . '/aset/banners/' . rawurlencode($filename) . '?v=' . filemtime($filePath),
                ];
                continue;
            }
        }
        $slides[] = ['slot' => $slot, 'url' => defaultBannerUrl($slot)];
    }
    return $slides;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') bannerRespond(['ok' => true, 'slides' => bannerSlides()]);
if ($method !== 'POST') {
    header('Allow: GET, POST');
    bannerRespond(['ok' => false, 'message' => 'Metode tidak didukung.'], 405);
}

// Melihat banner publik (landing page), tetapi mengubahnya wajib login.
require_once __DIR__ . '/../auth.php';
requireLoginApi();

$slot = filter_var($_GET['slot'] ?? null, FILTER_VALIDATE_INT);
if (!$slot || !isset(BANNER_DEFAULTS[$slot])) bannerRespond(['ok' => false, 'message' => 'Pilih banner yang valid.'], 422);

$upload = $_FILES['image'] ?? null;
if (!is_array($upload) || ($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    bannerRespond(['ok' => false, 'message' => 'Pilih file gambar sebelum menyimpan.'], 422);
}
if (($upload['size'] ?? 0) < 1 || $upload['size'] > 10 * 1024 * 1024) {
    bannerRespond(['ok' => false, 'message' => 'Ukuran gambar harus maksimal 10 MB.'], 422);
}

$imageInfo = @getimagesize($upload['tmp_name']);
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($upload['tmp_name']);
$types = [
    'image/png' => 'png',
    'image/jpeg' => 'jpg',
    'image/webp' => 'webp',
];
if (!$imageInfo || !isset($types[$mime])) {
    bannerRespond(['ok' => false, 'message' => 'Format gambar harus JPG, PNG, atau WebP.'], 422);
}

$directory = __DIR__ . '/../aset/banners';
if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
    bannerRespond(['ok' => false, 'message' => 'Folder penyimpanan banner tidak dapat dibuat.'], 500);
}

$configPath = __DIR__ . '/../aset/banner-config.json';
$config = is_file($configPath) ? json_decode((string)file_get_contents($configPath), true) : [];
if (!is_array($config)) $config = [];
$oldFilename = $config[(string)$slot] ?? '';
$filename = 'slide-' . $slot . '-' . bin2hex(random_bytes(8)) . '.' . $types[$mime];
$destination = $directory . '/' . $filename;
if (!move_uploaded_file($upload['tmp_name'], $destination)) {
    bannerRespond(['ok' => false, 'message' => 'Gambar tidak berhasil disimpan.'], 500);
}

$config[(string)$slot] = $filename;
$json = json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
if ($json === false || file_put_contents($configPath, $json . PHP_EOL, LOCK_EX) === false) {
    @unlink($destination);
    bannerRespond(['ok' => false, 'message' => 'Pengaturan banner tidak berhasil disimpan.'], 500);
}

if (is_string($oldFilename) && preg_match('/^slide-' . $slot . '-[a-f0-9]{16}\.(png|jpg|webp)$/', $oldFilename)) {
    @unlink($directory . '/' . $oldFilename);
}

bannerRespond(['ok' => true, 'slide' => bannerSlides()[$slot - 1]]);
