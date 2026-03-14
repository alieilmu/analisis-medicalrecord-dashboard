<?php
// api/config/database.php

// Default configurations (Local - Laragon)
$db_host = "localhost";
$db_user = "root";
$db_pass = ""; 
$db_name = "medical_dashboard";

// Production configurations (Detected by environment variables or host)
if (isset($_ENV['DB_HOST']) || getenv('DB_HOST')) {
    $db_host = getenv('DB_HOST') ?: $_ENV['DB_HOST'];
    $db_user = getenv('DB_USER') ?: $_ENV['DB_USER'];
    $db_pass = getenv('DB_PASS') ?: $_ENV['DB_PASS'];
    $db_name = getenv('DB_NAME') ?: $_ENV['DB_NAME'];
} elseif (isset($_SERVER['HTTP_HOST']) && $_SERVER['HTTP_HOST'] !== 'localhost' && $_SERVER['HTTP_HOST'] !== '127.0.0.1') {
    // Optional: Add specific logic for your production host here
    // $db_host = "your_production_host";
    // $db_user = "your_production_user";
    // $db_pass = "your_production_password";
}

define("DB_HOST", $db_host);
define("DB_USER", $db_user);
define("DB_PASS", $db_pass);
define("DB_NAME", $db_name);

function getConnection() {
    $conn = null;
    try {
        $conn = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
        $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $conn->exec("set names utf8");
    } catch(PDOException $exception) {
        // In production, you might want to log this instead of echoing
        error_log("Connection error: " . $exception->getMessage());
        if ($_SERVER['HTTP_HOST'] === 'localhost' || $_SERVER['HTTP_HOST'] === '127.0.0.1') {
            echo "Connection error: " . $exception->getMessage();
        } else {
            die("Internal Server Error: Database connection failed.");
        }
    }
    return $conn;
}
?>
