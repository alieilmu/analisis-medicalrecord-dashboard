<?php
require_once 'config/database.php';
$db = getConnection();
$stmt = $db->query("SELECT id, name FROM dokumen WHERE name LIKE '%Resume Medis%' OR name LIKE '%Informed Consent%' OR name LIKE '%Laporan Anestesi%' OR name LIKE '%Laporan Operasi%' OR name LIKE '%Anastesi%'");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
?>
