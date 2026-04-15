<?php
require_once 'api/config/database.php';
$conn = getConnection();

try {
    echo "Database Health Check\n=====================\n";
    $tables = ['unit', 'ruangan', 'dokumen', 'pasien', 'dokter', 'kunjungan', 'analisis_dokumen'];
    foreach ($tables as $table) {
        try {
            $stmt = $conn->query("SELECT COUNT(*) FROM $table");
            $count = $stmt->fetchColumn();
            echo "Table '$table': $count rows\n";
            
            if ($count > 0) {
                $stmt = $conn->query("SELECT * FROM $table LIMIT 1");
                $sample = $stmt->fetch(PDO::FETCH_ASSOC);
                echo "  Sample ID from '$table': " . (isset($sample['id']) ? $sample['id'] : 'N/A') . "\n";
            }
        } catch (Exception $e) {
            echo "Table '$table': ERROR - " . $e->getMessage() . "\n";
        }
    }
} catch (PDOException $e) {
    echo "Connection Failed: " . $e->getMessage() . "\n";
}
