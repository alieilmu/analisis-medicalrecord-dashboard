<?php
require_once 'api/config/database.php';
$db = getConnection();

$tables = ['users', 'unit', 'ruangan', 'pasien', 'dokumen', 'dokter', 'dokumen_unit_mapping', 'kunjungan_rm', 'kelengkapan_dokumen'];

foreach ($tables as $table) {
    $stmt = $db->query("SHOW CREATE TABLE $table");
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "-- Table: $table\n";
    echo $row['Create Table'] . ";\n\n";
}
?>
