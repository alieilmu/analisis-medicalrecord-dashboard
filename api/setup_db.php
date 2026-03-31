<?php
/**
 * api/setup_db.php
 * Unified Database Setup Script
 * 
 * Usage:
 * CLI: php api/setup_db.php [--reset]
 * Web: access via browser (reset disabled for safety)
 */

require_once __DIR__ . '/config/database.php';

$is_cli = (php_sapi_name() == 'cli');
$reset = $is_cli && in_array('--reset', $argv);

function log_msg($msg) {
    global $is_cli;
    echo $msg . ($is_cli ? "\n" : "<br>");
}

try {
    log_msg("=== Starting Database Setup ===");

    // 1. Connection without DB selected
    log_msg("Connecting to MySQL server at " . DB_HOST . "...");
    $pdo = getConnection(false);

    // 2. Create Database if not exists
    log_msg("Ensuring database '" . DB_NAME . "' exists...");
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

    // 3. Connect with DB selected
    $pdo->exec("USE `" . DB_NAME . "`");
    log_msg("Database selected.");

    // 3.1 Handle Reset
    if ($reset) {
        log_msg("Reset flag detected. Dropping existing tables...");
        $pdo->exec("SET FOREIGN_KEY_CHECKS = 0");
        
        // List tables in reverse order of dependencies or just drop all
        $tables = ['kelengkapan_dokumen', 'kunjungan_rm', 'dokter', 'dokumen_unit_mapping', 'dokumen', 'pasien', 'ruangan', 'unit', 'users'];
        foreach ($tables as $table) {
            $pdo->exec("DROP TABLE IF EXISTS `$table` CASCADE");
        }
        
        $pdo->exec("SET FOREIGN_KEY_CHECKS = 1");
        log_msg("Tables dropped successfully.");
    }

    // 4. Run Schema
    log_msg("Running schema from database/01_create_schema.sql...");
    $schema_file = __DIR__ . '/../database/01_create_schema.sql';
    if (!file_exists($schema_file)) {
        throw new Exception("Schema file not found: $schema_file");
    }
    
    $sql = file_get_contents($schema_file);
    // Remove comments
    $sql = preg_replace('/--.*$/m', '', $sql);
    // Split by semicolon
    $queries = array_filter(array_map('trim', explode(';', $sql)));
    
    foreach ($queries as $query) {
        if (!empty($query)) {
            $pdo->exec($query);
        }
    }
    log_msg("Schema executed successfully.");

    // 5. Run Seeder
    log_msg("Running data seeder...");
    $seeder_file = __DIR__ . '/../database/seed_data.php';
    if (!file_exists($seeder_file)) {
        throw new Exception("Seeder file not found: $seeder_file");
    }

    // Capture seeder output
    ob_start();
    include $seeder_file;
    $seeder_output = ob_get_clean();
    log_msg("Seeder completed.");
    
    // Optional: Log seeder output if in CLI
    if ($reset) {
        log_msg("Database was reset and re-seeded.");
    }

    log_msg("=== Setup Completed Successfully ===");

} catch (Exception $e) {
    log_msg("!!! CRITICAL ERROR: " . $e->getMessage());
    exit(1);
}
?>
