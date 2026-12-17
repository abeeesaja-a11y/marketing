<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

header('Cache-Control: no-store');

if (authIsLoggedIn()) {
    header('Location: index.php');
    exit;
}

$error = '';
$notice = isset($_GET['keluar']) ? 'Kamu sudah keluar dari sistem.' : '';
$hash = authMasterHash();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $remaining = authLockRemaining();
    if ($hash === null) {
        $error = 'Master key belum diatur di server. Hubungi pengelola website.';
    } elseif (!authCheckCsrf($_POST['csrf'] ?? null)) {
        $error = 'Halaman kedaluwarsa. Muat ulang lalu coba lagi.';
    } elseif ($remaining > 0) {
        $error = 'Terlalu banyak percobaan. Coba lagi dalam ' . (int)ceil($remaining / 60) . ' menit.';
    } else {
        $key = (string)($_POST['master_key'] ?? '');
        if ($key !== '' && password_verify($key, $hash)) {
            authClearFails();
            authLogin();
            header('Location: index.php');
            exit;
        }
        usleep(600000);
        authRegisterFail();
        $error = authLockRemaining() > 0
            ? 'Terlalu banyak percobaan. Akses dikunci sementara.'
            : 'Master key salah.';
    }
}

$csrf = authCsrf();
?><!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>Masuk | Marketing Workspace</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root{--purple:#351047;--purple-deep:#21072f;--purple-mid:#51216b;--gold:#f7c943;--gold-dark:#dcae20;--ink:#281a35;--muted:#82788b;--line:#eae5ef;--danger:#a3262f}
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font-family:Inter,system-ui,sans-serif;color:var(--ink);background:linear-gradient(145deg,var(--purple-deep),var(--purple) 55%,var(--purple-mid))}
    .card{width:100%;max-width:400px;background:#fff;border-radius:20px;padding:36px 32px;box-shadow:0 24px 60px rgba(20,4,30,.35)}
    .logo{display:flex;align-items:center;gap:12px;margin-bottom:24px}
    .logo img{width:44px;height:44px;object-fit:contain}
    .logo strong{display:block;font-size:17px;line-height:1.1}
    .logo small{color:var(--muted);letter-spacing:.14em;font-size:10px;font-weight:600}
    h1{margin:0 0 6px;font-size:22px}
    p.lead{margin:0 0 22px;color:var(--muted);font-size:14px;line-height:1.5}
    label{display:block;font-size:13px;font-weight:600;margin-bottom:8px}
    input[type=password]{width:100%;padding:13px 14px;font:inherit;border:1.5px solid var(--line);border-radius:12px;outline:none}
    input[type=password]:focus{border-color:var(--purple-mid);box-shadow:0 0 0 3px rgba(81,33,107,.15)}
    button{width:100%;margin-top:16px;padding:13px;border:0;border-radius:12px;background:var(--gold);color:var(--purple-deep);font:inherit;font-weight:700;cursor:pointer}
    button:hover{background:var(--gold-dark)}
    .msg{margin:0 0 16px;padding:11px 13px;border-radius:10px;font-size:13px;line-height:1.45}
    .msg.error{background:#fdecee;color:var(--danger)}
    .msg.ok{background:#eaf6ef;color:#287a55}
    .back{display:block;margin-top:20px;text-align:center;font-size:13px;color:var(--purple-mid);text-decoration:none}
    .back:hover{text-decoration:underline}
  </style>
</head>
<body>
  <main class="card">
    <div class="logo">
      <img src="aset/logo.png" alt="">
      <div><strong>Marketing</strong><small>WORKSPACE</small></div>
    </div>
    <h1>Masuk ke sistem</h1>
    <p class="lead">Halaman ini khusus tim marketing. Masukkan master key untuk melanjutkan.</p>
    <?php if ($error !== ''): ?><div class="msg error" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div><?php endif; ?>
    <?php if ($notice !== '' && $error === ''): ?><div class="msg ok" role="status"><?= htmlspecialchars($notice, ENT_QUOTES, 'UTF-8') ?></div><?php endif; ?>
    <form method="post" action="login.php" autocomplete="off">
      <input type="hidden" name="csrf" value="<?= htmlspecialchars($csrf, ENT_QUOTES, 'UTF-8') ?>">
      <label for="master_key">Master key</label>
      <input type="password" id="master_key" name="master_key" required autofocus autocomplete="current-password">
      <button type="submit">Masuk</button>
    </form>
    <a class="back" href="<?= htmlspecialchars(is_file(__DIR__ . '/../index.html') ? '../' : (is_file(__DIR__ . '/../landingpage/index.html') ? '../landingpage/' : '../'), ENT_QUOTES, 'UTF-8') ?>">&larr; Kembali ke web event</a>
  </main>
</body>
</html>
