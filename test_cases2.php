<?php
require_once 'api/config/database.php';
$conn = getConnection();
$stmt = $conn->query("SELECT id, case_id FROM dokumen WHERE case_id IS NOT NULL AND case_id != ''");
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "Count NOT NULL: " . count($res) . "\n";
foreach($res as $r) {
    echo $r['id'] . " => '" . $r['case_id'] . "'\n";
}
?>
