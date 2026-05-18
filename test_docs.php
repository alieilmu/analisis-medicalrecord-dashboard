<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT id, name FROM dokumen WHERE name LIKE '%consent%' OR name LIKE '%triage%' OR name LIKE '%observasi%' OR name LIKE '%anestesi%' OR name LIKE '%bedah%' OR name LIKE '%operasi%' OR name LIKE '%transfer%' OR name LIKE '%asesmen awal%' OR name LIKE '%catatan perkembangan%' OR name LIKE '%pemberian informasi%'");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
foreach($res as $r) {
    echo $r['id'] . " => " . $r['name'] . "\n";
}
?>
