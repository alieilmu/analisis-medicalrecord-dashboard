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
        $line = trim($line);
        if (empty($line) || strpos($line, '#') === 0) continue;
        
        if (strpos($line, '=') !== false) {
            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value);
            
            // Set for all access methods
            $_ENV[$name] = $value;
            $_SERVER[$name] = $value;
            if (function_exists('putenv')) {
                putenv("$name=$value");
            }
        }
    }
}

// Load environment variables from the root directory
loadEnv(__DIR__ . '/../../.env');

/**
 * Get Config
 */
function getDbConfig($key, $default = "") {
    return $_ENV[$key] ?? $_SERVER[$key] ?? getenv($key) ?: $default;
}

// Standardized Database Constants
define("DB_HOST", getDbConfig('DB_HOST', "localhost"));
define("DB_USER", getDbConfig('DB_USER', "root"));
define("DB_PASS", getDbConfig('DB_PASS', ""));
define("DB_NAME", getDbConfig('DB_NAME', "medical_dashboard"));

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
        
        // Return 500 with JSON even for non-local if it's an API call
        http_response_code(500);
        $errorMsg = "Database Connection Failed.";
        
        // For debugging on server, we can show slightly more info if it's explicitly allowed
        // But for now, let's at least show it's a connection issue and the host tried
        $detail = ($isLocal || getDbConfig('APP_DEBUG') === 'true') ? $exception->getMessage() : "Check your .env credentials.";
        
        die(json_encode([
            "error" => $errorMsg,
            "detail" => $detail,
            "host_tried" => DB_HOST
        ]));
    }
    return $conn;
}
?>
