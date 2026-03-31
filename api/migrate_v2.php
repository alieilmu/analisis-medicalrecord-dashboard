<?php
// api/migrate_v2.php
require_once __DIR__ . '/config/database.php';

function columnExists($db, $table, $column) {
    $stmt = $db->query("SHOW COLUMNS FROM `$table` LIKE '$column'");
    return $stmt->rowCount() > 0;
}

try {
    $db = getConnection();
    
    echo "Starting Migration V2 (Compatible Mode)...\n";

    // 1. Update kunjungan_rm
    if (!columnExists($db, 'kunjungan_rm', 'dokter_terlibat')) {
        $db->exec("ALTER TABLE kunjungan_rm ADD COLUMN dokter_terlibat TEXT NULL AFTER dpjp_name;");
        echo "- Column dokter_terlibat added.\n";
    } else {
        echo "- Column dokter_terlibat already exists.\n";
    }

    // 2. Update kelengkapan_dokumen
    $checklists = [
        'cek_waktu' => 'dokumen_id',
        'cek_nama' => 'cek_waktu',
        'cek_terbaca' => 'cek_nama',
        'cek_singkatan' => 'cek_terbaca',
        'cek_koreksi' => 'cek_singkatan',
        'cek_bagian_kosong' => 'cek_koreksi'
    ];

    foreach ($checklists as $col => $after) {
        if (!columnExists($db, 'kelengkapan_dokumen', $col)) {
            $db->exec("ALTER TABLE kelengkapan_dokumen ADD COLUMN $col TINYINT DEFAULT 1 AFTER $after;");
            echo "- Column $col added.\n";
        } else {
            echo "- Column $col already exists.\n";
        }
    }

    // 3. Update ENUM status_kelengkapan
    $sql3 = "ALTER TABLE kelengkapan_dokumen 
            MODIFY COLUMN status_kelengkapan ENUM('Lengkap', 'Belum Lengkap', 'Tidak Ada') NOT NULL;";
    $db->exec($sql3);
    echo "- Status ENUM updated successfully.\n";

    echo "\nMigration V2 completed successfully.\n";
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
