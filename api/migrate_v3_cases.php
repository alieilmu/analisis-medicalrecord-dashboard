<?php
/**
 * api/migrate_v3_cases.php
 * Migration to add master_case table and update dokumen table
 */

require_once __DIR__ . '/config/database.php';
$pdo = getConnection();

if (!$pdo) {
    die("Database connection failed");
}

try {
    echo "=== Starting Migration V3 (Cases) ===\n";

    // 1. Create master_case table
    echo "Creating 'master_case' table...\n";
    $pdo->exec("CREATE TABLE IF NOT EXISTS `master_case` (
        `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
        `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
        `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    // 2. Add case_id to dokumen table if not exists
    echo "Updating 'dokumen' table structure...\n";
    $columns = $pdo->query("SHOW COLUMNS FROM `dokumen` LIKE 'case_id'")->fetchAll();
    if (empty($columns)) {
        $pdo->exec("ALTER TABLE `dokumen` ADD COLUMN `case_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER `category` ");
        $pdo->exec("ALTER TABLE `dokumen` ADD KEY `fk_dokumen_case` (`case_id`)");
        $pdo->exec("ALTER TABLE `dokumen` ADD CONSTRAINT `fk_dokumen_case` FOREIGN KEY (`case_id`) REFERENCES `master_case` (`id`) ON DELETE SET NULL ON UPDATE CASCADE");
        echo "Column 'case_id' and FK added to 'dokumen'.\n";
    } else {
        echo "Column 'case_id' already exists in 'dokumen'.\n";
    }

    // 3. Seed initial cases
    echo "Seeding initial cases...\n";
    $initialCases = [
        ['id' => 'KLL', 'name' => 'KLL'],
        ['id' => 'HD', 'name' => 'Hemodialisa'],
        ['id' => 'TRF', 'name' => 'Transfusi'],
        ['id' => 'OPT', 'name' => 'Operatif'],
        ['id' => 'ITS', 'name' => 'Intensif'],
        ['id' => 'PSL', 'name' => 'Persalinan'],
        ['id' => 'DED', 'name' => 'Meninggal'],
        ['id' => 'RJK', 'name' => 'Rujuk']
    ];

    $stmt = $pdo->prepare("INSERT IGNORE INTO `master_case` (id, name) VALUES (?, ?)");
    foreach ($initialCases as $case) {
        $stmt->execute([$case['id'], $case['name']]);
        echo "Checked case: " . $case['name'] . "\n";
    }

    echo "=== Migration Completed Successfully ===\n";

} catch (Exception $e) {
    echo "!!! ERROR during migration: " . $e->getMessage() . "\n";
}
?>
