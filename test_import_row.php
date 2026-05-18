<?php
require_once 'api/config/database.php';
$conn = getConnection();
error_reporting(E_ALL);
ini_set('display_errors', 1);

try {
    $conn->beginTransaction();
    $id = '28';
    $name = 'NEONATAL HEARING SCREENING (DR. ENDANG, SP.T.H.T.K.L., M.KES.)';
    $unit_ids = ['UNT-004'];
    $case_id = null;

    $stmt = $conn->prepare("INSERT INTO dokumen (id, name, unit_id, category, case_id) VALUES (:id, :name, :unit_id, :category, :case_id)");
    $firstUnit = $unit_ids[0];
    $category = null;

    $stmt->bindParam(':id', $id);
    $stmt->bindParam(':name', $name);
    $stmt->bindParam(':unit_id', $firstUnit);
    $stmt->bindParam(':category', $category);
    $stmt->bindParam(':case_id', $case_id);
    
    $stmt->execute();
    echo "Dokumen inserted.\n";

    $stmtMap = $conn->prepare("INSERT INTO dokumen_unit_mapping (dokumen_id, unit_id) VALUES (?, ?)");
    foreach ($unit_ids as $uid) {
        $stmtMap->execute([$id, $uid]);
    }
    echo "Mapping inserted.\n";
    $conn->rollBack(); // Rollback so we don't mess up data
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
