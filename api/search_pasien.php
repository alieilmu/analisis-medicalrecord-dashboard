<?php
require_once __DIR__ . '/auth/middleware.php';
checkAuth();
require_once __DIR__ . '/config/database.php';

header('Content-Type: application/json');

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        throw new Exception('Method not allowed');
    }

    $q = isset($_GET['q']) ? trim($_GET['q']) : '';

    if (empty($q)) {
        echo json_encode([]);
        exit;
    }

    $db = getConnection();
    
    $query = "SELECT id, name, tgl_lahir, jk 
              FROM pasien 
              WHERE id LIKE :q OR name LIKE :q 
              LIMIT 15";
              
    $stmt = $db->prepare($query);
    $searchTerm = "%{$q}%";
    $stmt->execute([':q' => $searchTerm]);
    
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode($results);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
