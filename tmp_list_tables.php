<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SHOW TABLES");
$tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
echo "Tables in " . DB_NAME . ":\n";
foreach($tables as $t) {
    $c = $conn->query("SELECT COUNT(*) FROM `$t`")->fetchColumn();
    echo "- $t ($c rows)\n";
}
