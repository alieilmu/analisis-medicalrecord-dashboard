<?php
session_start();
header("Content-Type: application/json; charset=UTF-8");

require_once 'config/database.php';

// Check if user is logged in
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(["status" => "error", "message" => "Unauthorized"]);
    exit();
}

$db = getConnection();

// Function to check if current user is admin
function isAdmin() {
    return isset($_SESSION['type']) && $_SESSION['type'] === 'admin';
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        // Only admin can list users (or maybe others can see names? Let's restrict to admin for now, or just limit what is returned)
        if (!isAdmin()) {
            http_response_code(403);
            echo json_encode(["status" => "error", "message" => "Forbidden: Admin access required"]);
            exit();
        }

        $stmt = $db->query("SELECT id, username, name, type, created_at FROM users ORDER BY created_at DESC");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["status" => "success", "data" => $users]);

    } elseif ($method === 'POST') {
        // Only admin can create users
        if (!isAdmin()) {
            http_response_code(403);
            echo json_encode(["status" => "error", "message" => "Forbidden: Admin access required"]);
            exit();
        }

        $data = json_decode(file_get_contents("php://input"));
        
        if (!isset($data->username) || !isset($data->password) || !isset($data->name) || !isset($data->type)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Data tidak lengkap"]);
            exit();
        }

        // Check if username exists
        $check = $db->prepare("SELECT id FROM users WHERE username = ?");
        $check->execute([$data->username]);
        if ($check->fetch()) {
            http_response_code(409);
            echo json_encode(["status" => "error", "message" => "Username sudah digunakan"]);
            exit();
        }

        $password = password_hash($data->password, PASSWORD_DEFAULT);
        
        $stmt = $db->prepare("INSERT INTO users (username, password, name, type) VALUES (?, ?, ?, ?)");
        $stmt->execute([$data->username, $password, $data->name, $data->type]);
        
        echo json_encode(["status" => "success", "message" => "User berhasil dibuat"]);
    } else {
        http_response_code(405);
        echo json_encode(["status" => "error", "message" => "Method not allowed"]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
