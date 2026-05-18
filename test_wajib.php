<?php
require_once 'api/config/database.php';
$conn = getConnection();
$categoryFilter = 'Wajib';
$categories = explode(',', $categoryFilter);
$filteredCategories = array_map('trim', $categories);

$conditions = [];
$params = [];
$hasWajib = false;
$otherCases = [];

foreach ($filteredCategories as $cat) {
    if (strtolower($cat) === 'wajib' || strtolower($cat) === 'umum') {
        $hasWajib = true;
    } else {
        $otherCases[] = $cat;
    }
}

if ($hasWajib) {
    $conditions[] = "(d.case_id LIKE '%Wajib%' OR d.case_id LIKE '%Umum%' OR mc.name LIKE '%Wajib%' OR mc.name LIKE '%Umum%' OR d.category LIKE '%Wajib%' OR d.category LIKE '%Umum%')";
}
if (!empty($otherCases)) {
    $placeholders = str_repeat('?,', count($otherCases) - 1) . '?';
    $conditions[] = "(mc.name IN ($placeholders) OR d.case_id IN ($placeholders) OR d.category IN ($placeholders))";
    $params = array_merge($params, $otherCases, $otherCases, $otherCases);
}

$sql = "SELECT d.id, d.case_id, mc.name as mc_name FROM dokumen d LEFT JOIN master_case mc ON d.case_id = mc.id";
if (!empty($conditions)) {
    $sql .= " WHERE " . implode(' OR ', $conditions);
} else {
    $sql .= " WHERE 1=0";
}
$stmt = $conn->prepare($sql);
$stmt->execute($params);
$res = $stmt->fetchAll(PDO::FETCH_ASSOC);
echo "Count for Wajib only: " . count($res) . "\n";
?>
