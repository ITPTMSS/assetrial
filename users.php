<?php
require_once __DIR__ . '/utils.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                $stmt = db()->prepare('SELECT id, username, role, department, created_at FROM users WHERE id = ?');
                $stmt->execute([$id]);
                $row = $stmt->fetch();
                if (!$row) json_response(['error' => 'Not found'], 404);
                json_response(['data' => $row]);
            } else {
                $date_from = isset($_GET['date_from']) ? trim($_GET['date_from']) : null;
                $date_to = isset($_GET['date_to']) ? trim($_GET['date_to']) : null;

                $sql = 'SELECT id, username, role, department, created_at FROM users WHERE 1=1';
                $params = [];

                if ($date_from !== '' && $date_from !== null) {
                    $sql .= ' AND DATE(created_at) >= ?';
                    $params[] = $date_from;
                }
                if ($date_to !== '' && $date_to !== null) {
                    $sql .= ' AND DATE(created_at) <= ?';
                    $params[] = $date_to;
                }

                $sql .= ' ORDER BY id ASC';

                if (count($params) > 0) {
                    $stmt = db()->prepare($sql);
                    $stmt->execute($params);
                } else {
                    $stmt = db()->query($sql);
                }
                json_response(['data' => $stmt->fetchAll()]);
            }
            break;

        case 'POST':
            $b = get_json_body();
            $username = trim($b['username'] ?? '');
            $password = trim($b['password'] ?? '');
            $role = trim($b['role'] ?? 'User');
            $department = trim($b['department'] ?? '');
            if ($username === '' || $password === '') {
                json_response(['error' => 'Username dan password wajib diisi'], 400);
            }
            $stmt = db()->prepare('INSERT INTO users (username, password, role, department) VALUES (?,?,?,?)');
            $stmt->execute([$username, $password, $role, $department]);
            $newId = (int) db()->lastInsertId();
            $stmt = db()->prepare('SELECT id, username, role, department, created_at FROM users WHERE id = ?');
            $stmt->execute([$newId]);
            json_response(['data' => $stmt->fetch()], 201);
            break;

        case 'PUT':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            $b = get_json_body();
            if (isset($b['password']) && $b['password'] !== '') {
                $stmt = db()->prepare('UPDATE users SET username=?, password=?, role=?, department=? WHERE id=?');
                $stmt->execute([
                    $b['username'] ?? null,
                    $b['password'],
                    $b['role'] ?? 'User',
                    $b['department'] ?? null,
                    $id
                ]);
            } else {
                $stmt = db()->prepare('UPDATE users SET username=?, role=?, department=? WHERE id=?');
                $stmt->execute([
                    $b['username'] ?? null,
                    $b['role'] ?? 'User',
                    $b['department'] ?? null,
                    $id
                ]);
            }
            $stmt = db()->prepare('SELECT id, username, role, department, created_at FROM users WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['data' => $stmt->fetch()]);
            break;

        case 'DELETE':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            $stmt = db()->prepare('DELETE FROM users WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['success' => true]);
            break;

        default:
            json_response(['error' => 'Method not allowed'], 405);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    json_response(['error' => 'Server error'], 500);
}


