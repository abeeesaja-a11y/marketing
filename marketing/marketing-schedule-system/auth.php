<?php
declare(strict_types=1);

/*
 * Autentikasi master key untuk Sistem Marketing.
 * File ini hanya berisi fungsi; tidak menghasilkan output apa pun.
 * Hash master key disimpan di auth-config.php (tidak ikut GitHub).
 */

const AUTH_SESSION_NAME = 'marketing_sid';
const AUTH_SESSION_LIFETIME = 28800; // sesi berlaku 8 jam
const AUTH_MAX_FAILS = 5;            // gagal berturut-turut sebelum dikunci
const AUTH_LOCK_SECONDS = 900;       // lama penguncian: 15 menit

function authMasterHash(): ?string {
    $file = __DIR__ . '/auth-config.php';
    if (!is_file($file)) return null;
    $config = require $file;
    $hash = is_array($config) ? ($config['master_key_hash'] ?? '') : '';
    return is_string($hash) && $hash !== '' ? $hash : null;
}

function authStart(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name(AUTH_SESSION_NAME);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.gc_maxlifetime', (string)AUTH_SESSION_LIFETIME);
    session_start();
}

function authIsLoggedIn(): bool {
    authStart();
    return !empty($_SESSION['auth_ok'])
        && (int)($_SESSION['auth_at'] ?? 0) + AUTH_SESSION_LIFETIME > time();
}

function authLogin(): void {
    authStart();
    session_regenerate_id(true);
    $_SESSION['auth_ok'] = true;
    $_SESSION['auth_at'] = time();
}

function authLogout(): void {
    authStart();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $p['path'],
            'secure' => $p['secure'],
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }
    session_destroy();
}

function authCsrf(): string {
    authStart();
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return (string)$_SESSION['csrf'];
}

function authCheckCsrf(?string $token): bool {
    authStart();
    return is_string($token) && !empty($_SESSION['csrf']) && hash_equals((string)$_SESSION['csrf'], $token);
}

/** Untuk halaman HTML: arahkan ke login jika belum masuk. */
function requireLoginPage(): void {
    header('Cache-Control: no-store');
    if (authIsLoggedIn()) return;
    header('Location: login.php');
    exit;
}

/** Untuk endpoint API: balas 401 JSON jika belum masuk. */
function requireLoginApi(): void {
    if (authIsLoggedIn()) {
        session_write_close(); // lepas kunci sesi agar permintaan paralel tidak antre
        return;
    }
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['ok' => false, 'login' => true, 'message' => 'Sesi berakhir. Silakan masuk kembali.'], JSON_UNESCAPED_UNICODE);
    exit;
}

/* ---- Pembatasan percobaan login (per alamat IP) ---- */

function authThrottlePath(): string {
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'mk_login_' . hash('sha256', $ip) . '.json';
}

function authThrottleState(): array {
    $path = authThrottlePath();
    $data = is_file($path) ? json_decode((string)@file_get_contents($path), true) : null;
    return is_array($data) ? $data : ['fails' => 0, 'locked_until' => 0];
}

/** Sisa detik penguncian; 0 jika tidak terkunci. */
function authLockRemaining(): int {
    $state = authThrottleState();
    return max(0, (int)($state['locked_until'] ?? 0) - time());
}

function authRegisterFail(): void {
    $state = authThrottleState();
    if ((int)($state['locked_until'] ?? 0) > 0 && (int)$state['locked_until'] <= time()) {
        $state = ['fails' => 0, 'locked_until' => 0];
    }
    $state['fails'] = (int)($state['fails'] ?? 0) + 1;
    if ($state['fails'] >= AUTH_MAX_FAILS) {
        $state['locked_until'] = time() + AUTH_LOCK_SECONDS;
        $state['fails'] = 0;
    }
    @file_put_contents(authThrottlePath(), json_encode($state), LOCK_EX);
}

function authClearFails(): void {
    @unlink(authThrottlePath());
}
