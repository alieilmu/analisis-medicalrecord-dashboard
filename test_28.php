<?php
require_once 'api/config/database.php';
$conn = getConnection();
error_reporting(E_ALL);
ini_set('display_errors', 1);

try {
    $stmt = $conn->query("SELECT * FROM dokumen WHERE id = '28'");
    $docs = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "Dokumen '28': " . json_encode($docs) . "<br>";

    $stmt2 = $conn->query("SELECT * FROM dokumen_unit_mapping WHERE dokumen_id = '28'");
    $maps = $stmt2->fetchAll(PDO::FETCH_ASSOC);
    echo "Mapping '28': " . json_encode($maps) . "<br>";

    // Clean up to be safe
    $conn->query("DELETE FROM dokumen WHERE id = '28'");
    echo "Deleted '28'.<br>";

    // Now try my exact test script logic again but echo row counts
    $id = '28';
    $name = 'NEONATAL HEARING SCREENING (DR. ENDANG, SP.T.H.T.K.L., M.KES.)';
    $unit_ids = ['UNT-004', 'UNT-004']; // Wait! Is it duplicating in JS? I'll test one and then two.
    
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "<br>";
}
?>
