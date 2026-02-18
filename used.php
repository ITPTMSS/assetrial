<?php
require_once __DIR__ . '/utils.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? (int) $_GET['id'] : null;

try {
    switch ($method) {
        case 'GET':
            if ($id) {
                // Get single used asset record
                $stmt = db()->prepare('
                    SELECT u.*, a.code as asset_code, a.name as asset_name, a.quantity as total_quantity
                    FROM asset_used u
                    JOIN assets a ON u.asset_id = a.id
                    WHERE u.id = ?
                ');
                $stmt->execute([$id]);
                $used = $stmt->fetch();
                if (!$used) json_response(['error' => 'Not found'], 404);
                json_response(['data' => $used]);
            } else {
                $date_from = isset($_GET['date_from']) ? trim($_GET['date_from']) : null;
                $date_to = isset($_GET['date_to']) ? trim($_GET['date_to']) : null;

                $sql = '
                    SELECT u.*, a.code as asset_code, a.name as asset_name, a.quantity as total_quantity
                    FROM asset_used u
                    JOIN assets a ON u.asset_id = a.id
                    WHERE 1=1
                ';
                $params = [];

                if ($date_from !== '' && $date_from !== null) {
                    $sql .= ' AND u.date_used >= ?';
                    $params[] = $date_from;
                }
                if ($date_to !== '' && $date_to !== null) {
                    $sql .= ' AND u.date_used <= ?';
                    $params[] = $date_to;
                }

                $sql .= ' ORDER BY u.created_at DESC';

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
            $asset_id = $b['asset_id'] ?? null;
            $used_quantity = (int)($b['used_quantity'] ?? 1);
            
            if (!$asset_id) {
                json_response(['error' => 'Asset ID is required'], 400);
            }
            
            // Check if asset exists and has enough quantity
            $stmt = db()->prepare('SELECT quantity FROM assets WHERE id = ?');
            $stmt->execute([$asset_id]);
            $asset = $stmt->fetch();
            
            if (!$asset) {
                json_response(['error' => 'Asset not found'], 404);
            }
            
            // Calculate total used quantity for this asset
            $stmt = db()->prepare('SELECT COALESCE(SUM(used_quantity), 0) as total_used FROM asset_used WHERE asset_id = ?');
            $stmt->execute([$asset_id]);
            $used_data = $stmt->fetch();
            $total_used = (int)$used_data['total_used'];
            
            // Check if adding this quantity would exceed available
            if ($total_used + $used_quantity > $asset['quantity']) {
                json_response(['error' => 'Quantity tidak mencukupi. Tersedia: ' . ($asset['quantity'] - $total_used)], 400);
            }
            
            // Insert used asset record
            $stmt = db()->prepare('INSERT INTO asset_used (asset_id, used_quantity, used_by, notes, date_used) VALUES (?,?,?,?,?)');
            $stmt->execute([
                $asset_id,
                $used_quantity,
                $b['used_by'] ?? null,
                $b['notes'] ?? null,
                $b['date_used'] ?? date('Y-m-d'),
            ]);
            
            $newId = (int) db()->lastInsertId();
            $stmt = db()->prepare('
                SELECT u.*, a.code as asset_code, a.name as asset_name, a.quantity as total_quantity
                FROM asset_used u
                JOIN assets a ON u.asset_id = a.id
                WHERE u.id = ?
            ');
            $stmt->execute([$newId]);
            json_response(['data' => $stmt->fetch()], 201);
            break;

        case 'PUT':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            
            $b = get_json_body();
            $used_quantity = (int)($b['used_quantity'] ?? 1);
            
            // Get current used record
            $stmt = db()->prepare('SELECT asset_id, used_quantity FROM asset_used WHERE id = ?');
            $stmt->execute([$id]);
            $current = $stmt->fetch();
            
            if (!$current) {
                json_response(['error' => 'Used record not found'], 404);
            }
            
            $asset_id = $current['asset_id'];
            $old_used_quantity = (int)$current['used_quantity'];
            
            // Get asset total quantity
            $stmt = db()->prepare('SELECT quantity FROM assets WHERE id = ?');
            $stmt->execute([$asset_id]);
            $asset = $stmt->fetch();
            
            // Calculate total used quantity excluding current record
            $stmt = db()->prepare('SELECT COALESCE(SUM(used_quantity), 0) as total_used FROM asset_used WHERE asset_id = ? AND id != ?');
            $stmt->execute([$asset_id, $id]);
            $used_data = $stmt->fetch();
            $other_used = (int)$used_data['total_used'];
            
            // Check if new quantity would exceed available
            if ($other_used + $used_quantity > $asset['quantity']) {
                json_response(['error' => 'Quantity tidak mencukupi. Tersedia: ' . ($asset['quantity'] - $other_used)], 400);
            }
            
            // Update used asset record
            $stmt = db()->prepare('UPDATE asset_used SET used_quantity=?, used_by=?, notes=?, date_used=? WHERE id=?');
            $stmt->execute([
                $used_quantity,
                $b['used_by'] ?? null,
                $b['notes'] ?? null,
                $b['date_used'] ?? date('Y-m-d'),
                $id
            ]);
            
            $stmt = db()->prepare('
                SELECT u.*, a.code as asset_code, a.name as asset_name, a.quantity as total_quantity
                FROM asset_used u
                JOIN assets a ON u.asset_id = a.id
                WHERE u.id = ?
            ');
            $stmt->execute([$id]);
            json_response(['data' => $stmt->fetch()]);
            break;

        case 'DELETE':
            if (!$id) json_response(['error' => 'ID is required'], 400);
            
            // Delete the used record (quantity will automatically be restored)
            $stmt = db()->prepare('DELETE FROM asset_used WHERE id = ?');
            $stmt->execute([$id]);
            json_response(['success' => true]);
            break;

        default:
            json_response(['error' => 'Method not allowed'], 405);
    }
} catch (Throwable $e) {
    error_log($e->getMessage());
    json_response(['error' => 'Server error: ' . $e->getMessage()], 500);
}
