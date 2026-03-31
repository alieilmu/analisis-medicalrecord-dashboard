<?php
require_once 'config/database.php';
$conn = getConnection();

echo "Testing pasien table...\n";
$stmt = $conn->prepare("SELECT id, name, tgl_lahir, jk, status_pernikahan, title, alamat, created_at FROM pasien ORDER BY created_at DESC");
if($stmt->execute()) {
    echo "SUCCESS: " . json_encode(array_slice($stmt->fetchAll(PDO::FETCH_ASSOC), 0, 2));
} else {
    echo "FAILED: " . json_encode($stmt->errorInfo());
}
?>
