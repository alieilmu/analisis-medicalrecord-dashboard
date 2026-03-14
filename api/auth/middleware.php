<?php
// api/auth/middleware.php
session_start();

function checkAuth() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        header("Content-Type: application/json; charset=UTF-8");
        echo json_encode(["message" => "Unauthorized access. Please login."]);
        exit();
    }
}
?>
