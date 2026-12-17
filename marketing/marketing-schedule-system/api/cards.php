<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../cards-lib.php';

function cardRespond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function cardBaseUrl(): string {
    // /marketing-schedule-system/api/cards.php -> /marketing-schedule-system
    $script = (string)($_SERVER['SCRIPT_NAME'] ?? '/marketing-schedule-system/api/cards.php');
    $base = str_replace('\\', '/', dirname(dirname($script)));
    return $base === '/' || $base === '.' ? '' : rtrim($base, '/');
}

function cardText(string $key, int $max): string {
    return mb_substr(trim((string)($_POST[$key] ?? '')), 0, $max);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Landing page membaca kartu secara publik.
if ($method === 'GET') cardRespond(['ok' => true, 'cards' => cardItems(cardBaseUrl())]);

if ($method !== 'POST') {
    header('Allow: GET, POST');
    cardRespond(['ok' => false, 'message' => 'Metode tidak didukung.'], 405);
}

// Mengubah kartu wajib login.
require_once __DIR__ . '/../auth.php';
requireLoginApi();

$slot = filter_var($_POST['slot'] ?? null, FILTER_VALIDATE_INT);
if (!$slot || !in_array($slot, CARD_SLOTS, true)) {
    cardRespond(['ok' => false, 'message' => 'Pilih kartu yang valid.'], 422);
}

$badge = cardText('badge', 60);
$meta = cardText('meta', 120);
$title = cardText('title', 200);
$description = cardText('description', 3000);
$linkLabel = cardText('link_label', 40);
$linkUrl = cardNormalizeUrl(cardText('link_url', 2048));

if ($title === '') {
    cardRespond(['ok' => false, 'message' => 'Judul kartu wajib diisi.'], 422);
}
if (!cardIsValidUrl($linkUrl)) {
    cardRespond(['ok' => false, 'message' => 'Link tidak valid. Kosongkan jika tidak perlu, atau isi alamat lengkap, misalnya https://...'], 422);
}
if ($linkLabel === '') $linkLabel = 'Baca Selengkapnya';

// Foto bersifat opsional: tanpa foto baru, foto lama tetap dipakai.
$upload = $_FILES['image'] ?? null;
$hasUpload = is_array($upload) && ($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE;
$newExt = null;
if ($hasUpload) {
    $error = (int)$upload['error'];
    if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
        cardRespond(['ok' => false, 'message' => 'Ukuran foto melebihi batas server. Perkecil foto (maksimal 5 MB).'], 422);
    }
    if ($error !== UPLOAD_ERR_OK) {
        cardRespond(['ok' => false, 'message' => 'Foto gagal diunggah. Coba pilih ulang file-nya.'], 422);
    }
    if (($upload['size'] ?? 0) < 1 || $upload['size'] > CARD_MAX_IMAGE_BYTES) {
        cardRespond(['ok' => false, 'message' => 'Ukuran foto harus maksimal 5 MB.'], 422);
    }
    $imageInfo = @getimagesize($upload['tmp_name']);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name']);
    $types = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];
    if (!$imageInfo || !isset($types[$mime])) {
        cardRespond(['ok' => false, 'message' => 'Format foto harus JPG, PNG, atau WebP.'], 422);
    }
    $newExt = $types[$mime];
}

$directory = cardImageDir();
if (($hasUpload || !empty($_POST['remove_image'])) && !is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
    cardRespond(['ok' => false, 'message' => 'Folder penyimpanan foto tidak dapat dibuat.'], 500);
}
$aset = dirname(cardConfigPath());
if (!is_dir($aset) && !mkdir($aset, 0755, true) && !is_dir($aset)) {
    cardRespond(['ok' => false, 'message' => 'Folder aset tidak dapat dibuat.'], 500);
}

$config = cardReadConfig();
$saved = is_array($config[(string)$slot] ?? null) ? $config[(string)$slot] : [];
$oldFile = is_string($saved['image'] ?? null) ? $saved['image'] : '';
$newFile = $oldFile;
$destination = null;

if ($hasUpload) {
    $newFile = 'card-' . $slot . '-' . bin2hex(random_bytes(8)) . '.' . $newExt;
    $destination = $directory . '/' . $newFile;
    if (!move_uploaded_file($upload['tmp_name'], $destination)) {
        cardRespond(['ok' => false, 'message' => 'Foto tidak berhasil disimpan.'], 500);
    }
} elseif (!empty($_POST['remove_image'])) {
    $newFile = '';
}

$config[(string)$slot] = [
    'badge' => $badge,
    'meta' => $meta,
    'title' => $title,
    'description' => $description,
    'link_url' => $linkUrl,
    'link_label' => $linkLabel,
    'image' => $newFile,
];

$json = json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if ($json === false || file_put_contents(cardConfigPath(), $json . PHP_EOL, LOCK_EX) === false) {
    if ($destination !== null) @unlink($destination);
    cardRespond(['ok' => false, 'message' => 'Pengaturan kartu tidak berhasil disimpan. Periksa izin tulis folder aset.'], 500);
}

if ($newFile !== $oldFile && preg_match(cardImageNamePattern($slot), $oldFile)) {
    @unlink($directory . '/' . $oldFile);
}

$items = cardItems(cardBaseUrl());
cardRespond(['ok' => true, 'message' => 'Kartu berhasil disimpan.', 'card' => $items[$slot - 1]]);
