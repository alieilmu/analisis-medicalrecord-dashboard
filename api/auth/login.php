<?php
// api/auth/login.php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

require_once __DIR__ . '/../config/database.php';

session_start();

$data = json_decode(file_get_contents("php://input"));

if (!isset($data->username) || !isset($data->password)) {
    http_response_code(400);
    echo json_encode(["message" => "Unable to login. Data is incomplete."]);
    exit();
}

try {
    $db = getConnection();
    
    $query = "SELECT id, username, password, name, jabatan, type FROM users WHERE username = ? LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->execute([$data->username]);
    
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        if (password_verify($data->password, $user['password'])) {
            // Login success
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['name'] = $user['name'];
            $_SESSION['jabatan'] = $user['jabatan'];
            $_SESSION['type'] = $user['type'];

            http_response_code(200);
            echo json_encode([
                "message" => "Successful login.",
                "user" => [
                    "id" => $user['id'],
                    "username" => $user['username'],
                    "name" => $user['name'],
                    "jabatan" => $user['jabatan'],
                    "type" => $user['type']
                ]
            ]);
        } else {
            // Login failed: wrong password
            http_response_code(401);
            echo json_encode(["message" => "Password yang Anda masukkan salah."]);
        }
    } else {
        // Login failed: user not found
        http_response_code(404);
        echo json_encode(["message" => "User tidak terdaftar."]);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["message" => "Database error: " . $e->getMessage()]);
}
?>
