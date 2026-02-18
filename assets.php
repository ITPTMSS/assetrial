<?php
require_once __DIR__ . '/utils.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                $stmt = db()->prepare('SELECT * FROM assets WHERE id = ?');
                $stmt->execute([$id]);
                $asset = $stmt->fetch();
                if (!$asset) json_response(['error' => 'Not found'], 404);
                json_response(['data' => $asset]);
            } else {
                $date_from = isset($_GET['date_from']) ? trim($_GET['date_from']) : null;
                $date_to = isset($_GET['date_to']) ? trim($_GET['date_to']) : null;

                $sql = 'SELECT * FROM assets WHERE 1=1';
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
                $rows = $stmt->fetchAll();
                json_response(['data' => $rows]);
            }
            break;

        case 'POST':
            $b = get_json_body();
            $stmt = db()->prepare('INSERT INTO assets (code, name, category, description, price, quantity, department, status, purchase_date, assigned_to) VALUES (?,?,?,?,?,?,?,?,?,?)');
            $stmt->execute([
                $b['code'] ?? null,
                $b['name'] ?? null,
                $b['category'] ?? null,
                $b['description'] ?? null,
                $b['price'] !== '' ? $b['price'] : null,
                $b['quantity'] ?? 1,
                $b['department'] ?? null,
                $b['status'] ?? 'Available',
                $b['purchaseDate'] ?? null,
                $b['assignedTo'] ?? null,
            ]);
            $newId = (int) db()->lastInsertId();
            $stmt = db()->prepare('SELECT * FROM assets WHERE id = ?');
            $stmt->execute([$newId]);
            json_response(['data' => $stmt->fetch()], 201);
            break;

        case 'PUT':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            $b = get_json_body();
            
            // Check if new quantity is less than currently used quantity
            $stmt = db()->prepare('SELECT COALESCE(SUM(used_quantity), 0) as total_used FROM asset_used WHERE asset_id = ?');
            $stmt->execute([$id]);
            $used_data = $stmt->fetch();
            $total_used = (int)$used_data['total_used'];
            $new_quantity = (int)($b['quantity'] ?? 1);
            
            if ($new_quantity < $total_used) {
                json_response(['error' => 'Quantity baru tidak boleh kurang dari yang sedang digunakan (' . $total_used . ')'], 400);
            }
            
            $stmt = db()->prepare('UPDATE assets SET code=?, name=?, category=?, description=?, price=?, quantity=?, department=?, status=?, purchase_date=?, assigned_to=? WHERE id=?');
            $stmt->execute([
                $b['code'] ?? null,
                $b['name'] ?? null,
                $b['category'] ?? null,
                $b['description'] ?? null,
                $b['price'] !== '' ? $b['price'] : null,
                $new_quantity,
                $b['department'] ?? null,
                $b['status'] ?? 'Available',
                $b['purchaseDate'] ?? null,
                $b['assignedTo'] ?? null,
                $id
            ]);
            $stmt = db()->prepare('SELECT * FROM assets WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['data' => $stmt->fetch()]);
            break;

        case 'DELETE':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            $stmt = db()->prepare('DELETE FROM assets WHERE id = ?');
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


