<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT id, case_id FROM dokumen WHERE case_id LIKE '%Wajib%'");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "Count LIKE Wajib: " . count($res) . "\n";
print_r($res);
?>
