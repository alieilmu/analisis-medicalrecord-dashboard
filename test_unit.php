<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT * FROM unit WHERE id = 'UNT-004'");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "<pre>UNT-004: ";
print_r($res);
echo "</pre>";

$stmt2 = $conn->query("SELECT id FROM unit LIMIT 10");
$res2 = $stmt2->fetchAll(PDO::FETCH_ASSOC);
echo "<pre>Available units: ";
print_r($res2);
echo "</pre>";
?>
