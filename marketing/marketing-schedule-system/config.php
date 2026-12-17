<?php
declare(strict_types=1);

/*
 * Konfigurasi koneksi database.
 * Buat database terlebih dahulu dengan menjalankan database/schema.sql.
 * Ubah kredensial sesuai konfigurasi MySQL lokal/server Anda.
 */
const DB_HOST = '127.0.0.1';
const DB_NAME = 'marketing_schedule';
const DB_USER = 'root';
const DB_PASS = '';

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    return $pdo;
}

