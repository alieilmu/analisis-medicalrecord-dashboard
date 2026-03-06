<?php
// api/config/database.php

define("DB_HOST", "localhost");
define("DB_USER", "root");
define("DB_PASS", ""); // Default laragon password is empty
define("DB_NAME", "medical_dashboard");

function getConnection() {
    $conn = null;
    try {
        $conn = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
        $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $conn->exec("set names utf8");
    } catch(PDOException $exception) {
        echo "Connection error: " . $exception->getMessage();
    }
    return $conn;
}
?>
