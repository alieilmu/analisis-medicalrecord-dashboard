<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("DESCRIBE kunjungan_dokumen");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
print_r($res);
?>
