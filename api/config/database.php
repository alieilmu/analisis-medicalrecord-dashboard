<?php
// api/config/database.php

/**
 * Simple .env Loader
 * Loads environment variables from the root .env file.
 */
function loadEnv($path) {
    if (!file_exists($path)) {
        return;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos(trim($line), '#') === 0 || empty(trim($line))) continue;
        list($name, $value) = explode('=', $line, 2);
        $name = trim($name);
        $value = trim($value);
        if (!array_key_exists($name, $_SERVER) && !array_key_exists($name, $_ENV)) {
            putenv(sprintf('%s=%s', $name, $value));
            $_ENV[$name] = $value;
            $_SERVER[$name] = $value;
        }
    }
}

// Load environment variables from the root directory
loadEnv(__DIR__ . '/../../.env');

// Standardized Database Constants
define("DB_HOST", getenv('DB_HOST') ?: "localhost");
define("DB_USER", getenv('DB_USER') ?: "root");
define("DB_PASS", getenv('DB_PASS') ?: "");
define("DB_NAME", getenv('DB_NAME') ?: "medical_dashboard");

/**
 * Get Connection
 * @param bool $includeDb Whether to include the database name in the connection string.
 *                        Set to false when you need to create the database first.
 */
function getConnection($includeDb = true) {
    $conn = null;
    $dsn = "mysql:host=" . DB_HOST;
    if ($includeDb) {
        $dsn .= ";dbname=" . DB_NAME;
    }
    
    try {
        $conn = new PDO($dsn, DB_USER, DB_PASS);
        $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $conn->exec("set names utf8mb4");
    } catch(PDOException $exception) {
        $isLocal = (isset($_SERVER['HTTP_HOST']) && in_array($_SERVER['HTTP_HOST'], ['localhost', '127.0.0.1']));
        
        error_log("Connection error: " . $exception->getMessage());
        
        if ($isLocal) {
            die("Database Connection Error: " . $exception->getMessage());
        } else {
            http_response_code(500);
            die(json_encode(["error" => "Database connection failed."]));
        }
    }
    return $conn;
}
?>
