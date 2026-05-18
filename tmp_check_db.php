<?php
require_once __DIR__ . '/api/config/database.php';
$db = getConnection();
$stmt = $db->query("SELECT id, tgl_keluar, created_at, status_kunjungan FROM kunjungan_rm LIMIT 10");
$results = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($results);

// check how many > 30 days
$stmt = $db->query("SELECT count(*) as total FROM kunjungan_rm WHERE DATE(created_at) < DATE_SUB(CURDATE(), INTERVAL 30 DAY)");
print_r($stmt->fetch());
?>
