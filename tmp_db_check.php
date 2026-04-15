<?php
$config_file = __DIR__ . '/api/config.php';
if (!file_exists($config_file)) {
    die("Config file not found: $config_file");
}
require_once $config_file;

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "Connection Successful to " . DB_NAME . "\n\n";

    $tables = ['unit', 'ruangan', 'dokumen', 'pasien', 'dokter', 'kunjungan', 'analisis_dokumen'];
    foreach ($tables as $table) {
        try {
            $stmt = $pdo->query("SELECT COUNT(*) FROM $table");
            $count = $stmt->fetchColumn();
            echo "Table '$table': $count rows\n";
        } catch (Exception $e) {
            echo "Table '$table': ERROR - " . $e->getMessage() . "\n";
        }
    }
} catch (PDOException $e) {
    echo "Connection Failed: " . $e->getMessage() . "\n";
}
