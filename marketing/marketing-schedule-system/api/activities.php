<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../auth.php';

// Seluruh data kegiatan bersifat internal: wajib login.
requireLoginApi();

function respond(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function inputData(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

function cleanString(mixed $value, int $max = 2000): string {
    $text = trim((string)($value ?? ''));
    return mb_substr($text, 0, $max);
}

/** Link dokumentasi bersifat opsional; alamat tanpa http(s):// otomatis diberi https://. */
function normalizeUrl(string $url): string {
    if ($url === '') return '';
    if (!preg_match('~^[a-z][a-z0-9+.-]*://~i', $url)) $url = 'https://' . $url;
    return $url;
}

function isHttpUrl(string $url): bool {
    if (!filter_var($url, FILTER_VALIDATE_URL)) return false;
    return in_array(strtolower((string)parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true);
}

/** Pastikan tabel dan kolom jam ada, agar database lama/baru tetap bisa dipakai. */
function ensureSchema(PDO $pdo): void {
    $pdo->exec("CREATE TABLE IF NOT EXISTS activities (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        activity_name VARCHAR(180) NOT NULL,
        target_school VARCHAR(180) NOT NULL,
        activity_date DATE NOT NULL,
        start_time TIME NOT NULL DEFAULT '09:00:00',
        end_time TIME NOT NULL DEFAULT '10:00:00',
        person_in_charge VARCHAR(120) NOT NULL,
        status ENUM('planned', 'completed') NOT NULL DEFAULT 'planned',
        documentation_url VARCHAR(2048) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        INDEX idx_activity_date (activity_date),
        INDEX idx_status (status),
        INDEX idx_person_in_charge (person_in_charge)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $columns = $pdo->query('SHOW COLUMNS FROM activities')->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('start_time', $columns, true)) {
        $pdo->exec("ALTER TABLE activities ADD COLUMN start_time TIME NOT NULL DEFAULT '09:00:00' AFTER activity_date");
    }
    if (!in_array('end_time', $columns, true)) {
        $pdo->exec("ALTER TABLE activities ADD COLUMN end_time TIME NOT NULL DEFAULT '10:00:00' AFTER start_time");
    }
}

try {
    $pdo = db();
    ensureSchema($pdo);
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $q = cleanString($_GET['q'] ?? '', 180);
        $status = cleanString($_GET['status'] ?? '', 20);
        $from = cleanString($_GET['from'] ?? '', 10);
        $to = cleanString($_GET['to'] ?? '', 10);

        $where = [];
        $params = [];

        if ($q !== '') {
            $where[] = '(activity_name LIKE :q OR target_school LIKE :q OR person_in_charge LIKE :q OR notes LIKE :q)';
            $params[':q'] = '%' . $q . '%';
        }
        if (in_array($status, ['planned', 'completed'], true)) {
            $where[] = 'status = :status';
            $params[':status'] = $status;
        }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
            $where[] = 'activity_date >= :from_date';
            $params[':from_date'] = $from;
        }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            $where[] = 'activity_date <= :to_date';
            $params[':to_date'] = $to;
        }

        $sql = 'SELECT id, activity_name, target_school, activity_date, start_time, end_time, person_in_charge, status, documentation_url, notes, created_at, updated_at FROM activities';
        if ($where) $sql .= ' WHERE ' . implode(' AND ', $where);
        $sql .= ' ORDER BY activity_date ASC, id DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        respond(['ok' => true, 'activities' => $stmt->fetchAll()]);
    }

    if ($method === 'POST') {
        $data = inputData();
        $name = cleanString($data['activity_name'] ?? '', 180);
        $school = cleanString($data['target_school'] ?? '', 180);
        $date = cleanString($data['activity_date'] ?? '', 10);
        $startTime = cleanString($data['start_time'] ?? '09:00', 8);
        $endTime = cleanString($data['end_time'] ?? '10:00', 8);
        $pic = cleanString($data['person_in_charge'] ?? '', 120);
        $status = cleanString($data['status'] ?? 'planned', 20);
        $url = normalizeUrl(cleanString($data['documentation_url'] ?? '', 2048));
        $notes = cleanString($data['notes'] ?? '', 10000);

        if ($name === '' || $school === '' || $pic === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            respond(['ok' => false, 'message' => 'Nama kegiatan, tujuan sekolah, tanggal, dan penanggung jawab wajib diisi.'], 422);
        }
        if (!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $startTime)
            || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $endTime)
            || substr($endTime, 0, 5) <= substr($startTime, 0, 5)) {
            respond(['ok' => false, 'message' => 'Jam selesai harus lebih akhir daripada jam mulai.'], 422);
        }
        if (!in_array($status, ['planned', 'completed'], true)) {
            respond(['ok' => false, 'message' => 'Status tidak valid.'], 422);
        }
        if ($url !== '' && !isHttpUrl($url)) {
            respond(['ok' => false, 'message' => 'Link dokumentasi tidak valid. Kosongkan jika belum ada, atau isi alamat lengkap, misalnya https://drive.google.com/...'], 422);
        }

        $stmt = $pdo->prepare('INSERT INTO activities (activity_name, target_school, activity_date, start_time, end_time, person_in_charge, status, documentation_url, notes) VALUES (:name, :school, :date, :start_time, :end_time, :pic, :status, :url, :notes)');
        $stmt->execute([
            ':name' => $name, ':school' => $school, ':date' => $date,
            ':start_time' => substr($startTime, 0, 5), ':end_time' => substr($endTime, 0, 5),
            ':pic' => $pic, ':status' => $status, ':url' => $url ?: null, ':notes' => $notes ?: null
        ]);
        respond(['ok' => true, 'message' => 'Kegiatan berhasil ditambahkan.', 'id' => (int)$pdo->lastInsertId()], 201);
    }

    if ($method === 'PUT') {
        $data = inputData();
        $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) respond(['ok' => false, 'message' => 'ID kegiatan tidak valid.'], 422);

        $name = cleanString($data['activity_name'] ?? '', 180);
        $school = cleanString($data['target_school'] ?? '', 180);
        $date = cleanString($data['activity_date'] ?? '', 10);
        $startTime = cleanString($data['start_time'] ?? '09:00', 8);
        $endTime = cleanString($data['end_time'] ?? '10:00', 8);
        $pic = cleanString($data['person_in_charge'] ?? '', 120);
        $status = cleanString($data['status'] ?? 'planned', 20);
        $url = normalizeUrl(cleanString($data['documentation_url'] ?? '', 2048));
        $notes = cleanString($data['notes'] ?? '', 10000);

        if ($name === '' || $school === '' || $pic === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            respond(['ok' => false, 'message' => 'Nama kegiatan, tujuan sekolah, tanggal, dan penanggung jawab wajib diisi.'], 422);
        }
        if (!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $startTime)
            || !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $endTime)
            || substr($endTime, 0, 5) <= substr($startTime, 0, 5)) {
            respond(['ok' => false, 'message' => 'Jam selesai harus lebih akhir daripada jam mulai.'], 422);
        }
        if (!in_array($status, ['planned', 'completed'], true)) {
            respond(['ok' => false, 'message' => 'Status tidak valid.'], 422);
        }
        if ($url !== '' && !isHttpUrl($url)) {
            respond(['ok' => false, 'message' => 'Link dokumentasi tidak valid. Kosongkan jika belum ada, atau isi alamat lengkap, misalnya https://drive.google.com/...'], 422);
        }

        $stmt = $pdo->prepare('UPDATE activities SET activity_name=:name, target_school=:school, activity_date=:date, start_time=:start_time, end_time=:end_time, person_in_charge=:pic, status=:status, documentation_url=:url, notes=:notes WHERE id=:id');
        $stmt->execute([
            ':name' => $name, ':school' => $school, ':date' => $date,
            ':start_time' => substr($startTime, 0, 5), ':end_time' => substr($endTime, 0, 5),
            ':pic' => $pic, ':status' => $status, ':url' => $url ?: null,
            ':notes' => $notes ?: null, ':id' => $id
        ]);
        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare('SELECT id FROM activities WHERE id = ?');
            $check->execute([$id]);
            if (!$check->fetch()) respond(['ok' => false, 'message' => 'Kegiatan tidak ditemukan.'], 404);
        }
        respond(['ok' => true, 'message' => 'Kegiatan berhasil diperbarui.']);
    }

    if ($method === 'PATCH') {
        $data = inputData();
        $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
        $status = cleanString($data['status'] ?? '', 20);
        if (!$id || !in_array($status, ['planned', 'completed'], true)) {
            respond(['ok' => false, 'message' => 'Data perubahan status tidak valid.'], 422);
        }
        $stmt = $pdo->prepare('UPDATE activities SET status = :status WHERE id = :id');
        $stmt->execute([':status' => $status, ':id' => $id]);
        respond(['ok' => true, 'message' => 'Status kegiatan diperbarui.']);
    }

    if ($method === 'DELETE') {
        $data = inputData();
        $id = filter_var($data['id'] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id < 1) respond(['ok' => false, 'message' => 'ID kegiatan tidak valid.'], 422);
        $stmt = $pdo->prepare('DELETE FROM activities WHERE id = ?');
        $stmt->execute([$id]);
        if (!$stmt->rowCount()) respond(['ok' => false, 'message' => 'Kegiatan tidak ditemukan.'], 404);
        respond(['ok' => true, 'message' => 'Kegiatan berhasil dihapus.']);
    }

    header('Allow: GET, POST, PUT, PATCH, DELETE');
    respond(['ok' => false, 'message' => 'Metode tidak didukung.'], 405);
} catch (Throwable $e) {
    error_log((string)$e);
    respond(['ok' => false, 'message' => 'Terjadi kesalahan server. Periksa konfigurasi database dan log PHP.'], 500);
}
