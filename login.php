<?php
require_once __DIR__ . '/utils.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$body = get_json_body();
$username = trim($body['username'] ?? '');
$password = trim($body['password'] ?? '');

if ($username === '' || $password === '') {
    json_response(['error' => 'Username dan password wajib diisi'], 400);
}

try {
    $stmt = db()->prepare('SELECT id, username, password, role, department FROM users WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    // For demo: if password is stored in plain text like the seed
    $valid = $user && $password === ($user['password'] ?? '');

    if (!$valid) {
        json_response(['error' => 'Login gagal'], 401);
    }

    unset($user['password']);
    json_response(['user' => $user]);
} catch (Throwable $e) {
    error_log($e->getMessage());
    json_response(['error' => 'Server error'], 500);
}


