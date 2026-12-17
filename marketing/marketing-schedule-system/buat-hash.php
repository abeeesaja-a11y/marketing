<?php
declare(strict_types=1);

/*
 * Pembuat hash master key. Tidak menyimpan apa pun di server.
 * HAPUS file ini dari hosting setelah hash disalin ke auth-config.php.
 */
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$hash = '';
$error = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $key = (string)($_POST['master_key'] ?? '');
    if (mb_strlen($key) < 10) {
        $error = 'Master key minimal 10 karakter. Disarankan kalimat sandi yang panjang.';
    } else {
        $hash = password_hash($key, PASSWORD_DEFAULT);
    }
}
?><!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>Buat hash master key</title>
  <style>
    body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#281a35;line-height:1.5}
    input[type=password],textarea{width:100%;padding:11px;font:inherit;border:1.5px solid #d9d2e0;border-radius:10px;box-sizing:border-box}
    textarea{font-family:ui-monospace,monospace;font-size:13px}
    button{margin-top:12px;padding:11px 20px;border:0;border-radius:10px;background:#351047;color:#fff;font:inherit;font-weight:600;cursor:pointer}
    .warn{background:#fff6dc;border:1px solid #f1d98a;padding:12px 14px;border-radius:10px;font-size:14px}
    .err{color:#a3262f}
  </style>
</head>
<body>
  <h1>Buat hash master key</h1>
  <p class="warn"><strong>Hapus file ini dari hosting</strong> setelah selesai. Jangan kirim master key ke siapa pun lewat chat atau email.</p>
  <form method="post" autocomplete="off">
    <p><label for="k">Master key baru (minimal 10 karakter)</label></p>
    <input type="password" id="k" name="master_key" required autofocus autocomplete="new-password">
    <button type="submit">Buat hash</button>
  </form>
  <?php if ($error !== ''): ?><p class="err"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></p><?php endif; ?>
  <?php if ($hash !== ''): ?>
    <h2>Hash kamu</h2>
    <p>Salin seluruh teks ini ke <code>auth-config.php</code> pada bagian <code>master_key_hash</code>:</p>
    <textarea rows="3" readonly onclick="this.select()"><?= htmlspecialchars($hash, ENT_QUOTES, 'UTF-8') ?></textarea>
  <?php endif; ?>
</body>
</html>
