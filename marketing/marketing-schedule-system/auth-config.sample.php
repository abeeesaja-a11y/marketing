<?php
/*
 * CARA MEMBUAT auth-config.php
 * 1. Buka /marketing-schedule-system/buat-hash.php di browser.
 * 2. Ketik master key pilihanmu, salin hasil hash-nya.
 * 3. Salin file ini menjadi auth-config.php, lalu ganti nilai di bawah dengan hash tadi.
 * 4. Hapus buat-hash.php dari hosting.
 *
 * auth-config.php TIDAK boleh diunggah ke GitHub (sudah dimasukkan ke .gitignore).
 */
return [
    'master_key_hash' => '$2y$10$lriWQkOnVS4Bvb3y6fMiN.K5dQ255J/nHz9TgbZb3vgj0TFSWoP16',
];
