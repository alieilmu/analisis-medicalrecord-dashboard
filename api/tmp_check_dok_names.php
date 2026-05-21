<?php
require_once 'config/database.php';
$db = getConnection();
$stmt = $db->query("SELECT * FROM dokumen WHERE name LIKE '%Resume%' OR name LIKE '%Informed%' OR name LIKE '%Anastesi%' OR name LIKE '%Operasi%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
?>
