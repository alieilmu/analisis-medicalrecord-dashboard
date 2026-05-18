<?php
require_once 'api/config/database.php';
$conn = getConnection();
// Check if it exists
$stmt = $conn->query("SELECT * FROM master_case WHERE name = 'Formulir Wajib'");
if ($stmt->rowCount() == 0) {
    $insert = $conn->prepare("INSERT INTO master_case (id, name) VALUES (?, ?)");
    $insert->execute(['WJB', 'Formulir Wajib']);
    echo "Inserted Formulir Wajib into master_case table.";
} else {
    echo "Formulir Wajib already exists.";
}
?>
