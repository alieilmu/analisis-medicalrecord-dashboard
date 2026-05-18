<?php
require_once __DIR__ . '/api/config/database.php';
$db = getConnection();

// Find an incomplete record
$query = "SELECT k.id FROM kunjungan_rm k 
          WHERE k.status_kunjungan != 'Diarsip' 
          AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada'))
          LIMIT 1";
$stmt = $db->query($query);
$record = $stmt->fetch(PDO::FETCH_ASSOC);

if ($record) {
    $id = $record['id'];
    // Backdate it by 35 days
    $updateQuery = "UPDATE kunjungan_rm SET created_at = DATE_SUB(NOW(), INTERVAL 35 DAY) WHERE id = ?";
    $stmtUpdate = $db->prepare($updateQuery);
    $stmtUpdate->execute([$id]);
    echo "Updated record $id to be 35 days old (DMR candidate).";
} else {
    echo "No incomplete records found to backdate.";
}
?>
