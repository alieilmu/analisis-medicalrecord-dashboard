<?php
require 'api/config/database.php';
$conn = getConnection();
echo "Table Structure for 'dokumen':\n";
$stmt = $conn->query('DESCRIBE dokumen');
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));

echo "\nTable Structure for 'dokumen_unit_mapping':\n";
try {
    $stmt = $conn->query('DESCRIBE dokumen_unit_mapping');
    print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
} catch (Exception $e) {
    echo "Error describing dokumen_unit_mapping: " . $e->getMessage() . "\n";
}

echo "\nChecking Foreign Keys:\n";
$stmt = $conn->query("SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME 
                      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
                      WHERE TABLE_SCHEMA = 'medical_dashboard' AND TABLE_NAME IN ('dokumen', 'dokumen_unit_mapping')");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
?>
