<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST' && authCheckCsrf($_POST['csrf'] ?? null)) {
    authLogout();
    header('Location: login.php?keluar=1');
    exit;
}

header('Location: index.php');
exit;
