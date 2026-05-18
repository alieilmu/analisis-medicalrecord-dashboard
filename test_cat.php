<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT category, COUNT(*) as count FROM dokumen GROUP BY category");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "<pre>Category distribution:\n";
print_r($res);
echo "</pre>";

$stmt2 = $conn->query("SELECT case_id, COUNT(*) as count FROM dokumen GROUP BY case_id");
$res2 = $stmt2->fetchAll(PDO::FETCH_ASSOC);
echo "<pre>Case_id distribution:\n";
print_r($res2);
echo "</pre>";
?>
