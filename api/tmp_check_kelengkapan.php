<?php
require_once 'config/database.php';
$db = getConnection();
$stmt = $db->query("DESCRIBE kelengkapan_dokumen");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
?>
