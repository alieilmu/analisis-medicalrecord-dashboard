<?php
require_once 'api/config/database.php';
$conn = getConnection();
error_reporting(E_ALL);
ini_set('display_errors', 1);

$categoryFilter = 'Wajib,Hemodialisa,Transfusi,Operatif';
$categories = explode(',', $categoryFilter);
$filteredCategories = array_filter($categories, function($c) {
    return strtolower(trim($c)) !== 'wajib' && strtolower(trim($c)) !== 'umum';
});

$sql = "SELECT d.id, d.case_id, mc.name as mc_name FROM dokumen d LEFT JOIN master_case mc ON d.case_id = mc.id WHERE d.case_id IS NULL";
$params = [];
if (!empty($filteredCategories)) {
    $placeholders = str_repeat('?,', count($filteredCategories) - 1) . '?';
    $sql .= " OR mc.name IN ($placeholders) OR d.case_id IN ($placeholders)";
    $params = array_merge(array_values($filteredCategories), array_values($filteredCategories));
}
echo "SQL: $sql\n";
echo "Params: "; print_r($params);
$stmt = $conn->prepare($sql);
$stmt->execute($params);
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "Count: " . count($res) . "\n";
?>
