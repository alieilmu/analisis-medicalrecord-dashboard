<?php
require_once 'config/database.php';
$db = getConnection();

$tables = ['pasien', 'kunjungan_rm', 'dokumen', 'kelengkapan_dokumen'];
foreach ($tables as $t) {
    echo "TABLE $t:\n";
    $stmt = $db->query("DESCRIBE $t");
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
    echo "\n";
}

// Get the last No RM
$stmt = $db->query("SELECT no_rkm_medis FROM pasien ORDER BY no_rkm_medis DESC LIMIT 5");
echo "LAST 5 PASIEN RM:\n";
print_r($stmt->fetchAll(PDO::FETCH_COLUMN));

// Get mandatory documents
$stmt = $db->query("SELECT id, name FROM dokumen WHERE is_wajib = 1 OR is_wajib = '1' OR is_wajib = 'true' OR is_wajib = true"); // just guessing the column
echo "WAJIB DOCS:\n";
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

?>
