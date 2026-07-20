<?php
// api/auth/session.php
session_start();

header("Content-Type: application/json; charset=UTF-8");

if (isset($_SESSION['user_id'])) {
    echo json_encode([
        "isLoggedIn" => true,
        "user" => [
            "id" => $_SESSION['user_id'],
            "username" => $_SESSION['username'],
            "name" => $_SESSION['name'],
            "jabatan" => isset($_SESSION['jabatan']) ? $_SESSION['jabatan'] : '',
            "type" => isset($_SESSION['type']) ? $_SESSION['type'] : 'petugas'
        ]
    ]);
} else {
    echo json_encode(["isLoggedIn" => false]);
}
?>
