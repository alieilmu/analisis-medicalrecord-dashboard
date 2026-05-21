<?php
require_once 'config/database.php';
$db = getConnection();
$stmt = $db->query("SELECT * FROM master_dokumen LIMIT 20");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
?>
