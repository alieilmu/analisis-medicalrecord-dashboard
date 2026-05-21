<?php
require_once 'config/database.php';
$db = getConnection();
$year = 2026;

$sql = "SELECT 
            md.nama_dokumen as name,
            SUM(CASE WHEN kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada') THEN 1 ELSE 0 END) as incomplete_count,
            COUNT(kd.id) as total_count
        FROM kelengkapan_dokumen kd
        JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
        JOIN master_dokumen md ON kd.dokumen_id = md.id
        WHERE YEAR(k.tgl_keluar) = :year
        GROUP BY md.id, md.nama_dokumen
        ORDER BY incomplete_count DESC
        LIMIT 10";

$stmt = $db->prepare($sql);
$stmt->execute([':year' => $year]);
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($results);
?>
