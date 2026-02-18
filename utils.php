<?php
require_once __DIR__ . '/../config.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function json_response($data, int $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function get_json_body() {
    $input = file_get_contents('php://input');
    return $input ? json_decode($input, true) : [];
}

function db() {
    return getDBConnection();
}
?>


