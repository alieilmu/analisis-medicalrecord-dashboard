<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT * FROM master_case");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "<pre>master_case:\n";
print_r($res);
echo "</pre>";
?>
