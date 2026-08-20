<?php
// api/settings.php
session_start();
header("Content-Type: application/json; charset=UTF-8");

require_once 'config/database.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

$db = getConnection();
$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $stmt = $db->query("SELECT setting_key, setting_value FROM app_settings");
        $rows = $stmt->fetchAll(PDO::FETCH_KEY_PAIR);
        echo json_encode(["status" => "success", "data" => $rows]);

    } elseif ($method === 'POST' || $method === 'PUT') {
        if (!isset($_SESSION['type']) || $_SESSION['type'] !== 'admin') {
            http_response_code(403);
            echo json_encode(["status" => "error", "message" => "Forbidden: Admin access required"]);
            exit();
        }

        $data = json_decode(file_get_contents("php://input"), true);
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Data tidak valid"]);
            exit();
        }

        $stmt = $db->prepare("
            INSERT INTO app_settings (setting_key, setting_value) VALUES (:key, :value)
            ON DUPLICATE KEY UPDATE setting_value = :value
        ");
        foreach ($data as $key => $value) {
            $stmt->execute([':key' => $key, ':value' => $value]);
        }

        echo json_encode(["status" => "success", "message" => "Pengaturan berhasil disimpan"]);
    } else {
        http_response_code(405);
        echo json_encode(["status" => "error", "message" => "Method not allowed"]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
