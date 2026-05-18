<?php
require_once __DIR__ . '/api/config/database.php';
$db = getConnection();

// check if the backdated record now matches the DMR exact logic in the API
$query = "
    SELECT 
        k.id, k.tgl_keluar, k.created_at, k.status_kunjungan
    FROM kunjungan_rm k
    LEFT JOIN pasien p ON k.pasien_id = p.id
    WHERE 1=1
    AND DATE(k.tgl_keluar) BETWEEN '2026-02-18' AND '2026-04-18'
    AND k.status_kunjungan != 'Diarsip' 
    AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) 
    AND DATE(k.created_at) < DATE_SUB(CURDATE(), INTERVAL 30 DAY)
";

$stmt = $db->query($query);
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($results);
?>
