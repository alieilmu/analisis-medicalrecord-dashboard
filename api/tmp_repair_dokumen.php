<?php
require_once 'api/config/database.php';
$conn = getConnection();

try {
    echo "Starting Migration...\n";

    // 0. Ensure 'dokumen' and 'unit' use a consistent collation
    $conn->exec("ALTER TABLE unit CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $conn->exec("ALTER TABLE dokumen CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "Tables 'unit' and 'dokumen' converted to utf8mb4_unicode_ci.\n";

    // 1. Create mapping table if not exists
    $sqlMapping = "CREATE TABLE IF NOT EXISTS dokumen_unit_mapping (
        dokumen_id VARCHAR(20) NOT NULL,
        unit_id VARCHAR(20) NOT NULL,
        PRIMARY KEY (dokumen_id, unit_id),
        CONSTRAINT fk_mapping_dokumen FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_mapping_unit FOREIGN KEY (unit_id) REFERENCES unit(id) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";
    
    $conn->exec($sqlMapping);
    echo "Table 'dokumen_unit_mapping' created with correct collation.\n";

    // 2. Modify 'dokumen' table to make unit_id nullable
    $sqlModifyDokumen = "ALTER TABLE dokumen MODIFY unit_id VARCHAR(20) NULL";
    $conn->exec($sqlModifyDokumen);
    echo "Table 'dokumen' modified: unit_id is now nullable.\n";

    // 3. Optional: Move existing data from dokumen.unit_id to mapping table
    $stmt = $conn->query("SELECT id, unit_id FROM dokumen WHERE unit_id IS NOT NULL");
    $docs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if ($docs) {
        $stmtInsert = $conn->prepare("INSERT IGNORE INTO dokumen_unit_mapping (dokumen_id, unit_id) VALUES (?, ?)");
        foreach ($docs as $doc) {
            $stmtInsert->execute([$doc['id'], $doc['unit_id']]);
        }
        echo "Migrated " . count($docs) . " existing relations to mapping table.\n";
    }

    echo "Migration Completed Successfully!\n";

} catch (Exception $e) {
    echo "Migration Failed: " . $e->getMessage() . "\n";
}
?>
