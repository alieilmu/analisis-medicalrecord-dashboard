<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT count(*) as total FROM dokumen");
$res = $stmt->fetch(PDO::FETCH_ASSOC);
echo "Total documents: " . $res['total'] . "\n";
?>
