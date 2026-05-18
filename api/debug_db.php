<?php
require_once 'config/database.php';
$conn = getConnection();

header('Content-Type: application/json');

$results = [];

// 1. Check master_case table
try {
    $stmt = $conn->query("SHOW TABLES LIKE 'master_case'");
    $results['master_case_table_exists'] = $stmt->rowCount() > 0;
} catch (Exception $e) {
    $results['master_case_table_error'] = $e->getMessage();
}

// 2. Check dokumen columns
try {
    $stmt = $conn->query("DESCRIBE dokumen");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $results['dokumen_columns'] = array_column($columns, 'Field');
    $results['case_id_exists'] = in_array('case_id', $results['dokumen_columns']);
} catch (Exception $e) {
    $results['dokumen_table_error'] = $e->getMessage();
}

// 3. Try a simple SELECT from dokumen
try {
    $stmt = $conn->query("SELECT d.id, d.name, d.case_id FROM dokumen d LIMIT 1");
    $results['select_dokumen_success'] = true;
    $results['sample_data'] = $stmt->fetch(PDO::FETCH_ASSOC);
} catch (Exception $e) {
    $results['select_dokumen_error'] = $e->getMessage();
}

echo json_encode($results, JSON_PRETTY_PRINT);
?>
