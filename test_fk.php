<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SHOW CREATE TABLE dokumen_unit_mapping");
$res = $stmt->fetch(PDO::FETCH_ASSOC);
echo "<pre>";
print_r($res);
echo "</pre>";
?>
