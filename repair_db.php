<?php
require_once 'api/config/database.php';
$conn = getConnection();

if (!$conn) {
    die("Connection failed");
}

try {
    echo "<h1>Database Repair Tool</h1>";

    // 1. Create master_case
    echo "Ensuring master_case table exists... ";
    $conn->exec("CREATE TABLE IF NOT EXISTS `master_case` (
        `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
        `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
        `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
        `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    echo "DONE.<br>";

    // 2. Add case_id to dokumen
    echo "Ensuring case_id column exists in dokumen table... ";
    $stmt = $conn->query("SHOW COLUMNS FROM dokumen LIKE 'case_id'");
    if ($stmt->rowCount() == 0) {
        $conn->exec("ALTER TABLE dokumen ADD COLUMN case_id varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER category");
        echo "ADDED.<br>";
    } else {
        echo "EXISTS.<br>";
    }

    // 3. Seed cases
    echo "Seeding cases... ";
    $cases = [
        ['KLL', 'KLL'], ['HD', 'Hemodialisa'], ['TRF', 'Transfusi'], 
        ['OPT', 'Operatif'], ['ITS', 'Intensif'], ['PSL', 'Persalinan'], 
        ['DED', 'Meninggal'], ['RJK', 'Rujuk']
    ];
    $stmt = $conn->prepare("INSERT IGNORE INTO master_case (id, name) VALUES (?, ?)");
    foreach ($cases as $c) {
        $stmt->execute($c);
    }
    echo "DONE.<br>";

    echo "<h2 style='color: green;'>Repair Successful!</h2>";
    echo "<p>Sekarang silakan refresh halaman Master Dokumen.</p>";

} catch (Exception $e) {
    echo "<h2 style='color: red;'>Error: " . $e->getMessage() . "</h2>";
}
?>
