<?php
require_once __DIR__ . '/api/config/database.php';
$db = getConnection();

$query = "SELECT id, tgl_keluar, created_at, status_kunjungan 
          FROM kunjungan_rm k 
          WHERE k.status_kunjungan != 'Diarsip' 
          AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) 
          AND DATE(k.created_at) < DATE_SUB(CURDATE(), INTERVAL 30 DAY)";

$stmt = $db->query($query);
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($results);
?>
