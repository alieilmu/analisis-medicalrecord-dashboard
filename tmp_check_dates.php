<?php
require_once __DIR__ . '/api/config/database.php';
$db = getConnection();
$stmt = $db->query("SELECT id, tgl_keluar, created_at FROM kunjungan_rm WHERE id = 'KNJ-202604-001'");
print_r($stmt->fetch(PDO::FETCH_ASSOC));
?>
