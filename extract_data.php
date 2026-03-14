<?php
require_once 'api/config/database.php';
$db = getConnection();

$tables = ['unit', 'ruangan', 'pasien', 'dokumen', 'dokter', 'dokumen_unit_mapping', 'kunjungan_rm', 'kelengkapan_dokumen'];

foreach ($tables as $table) {
    echo "--- Table: $table ---\n";
    $stmt = $db->query("SELECT * FROM $table");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($rows) . "\n\n";
}
?>
