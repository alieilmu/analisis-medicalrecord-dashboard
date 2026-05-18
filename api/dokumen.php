<?php
require_once __DIR__ . '/auth/middleware.php';
checkAuth();
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once 'config/database.php';
$conn = getConnection();
if (!$conn) {
    http_response_code(500);
    echo json_encode(["message" => "Database connection failed"]);
    exit();
}

$method = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents("php://input"));

switch ($method) {
    case 'GET':
        $categoryFilter = isset($_GET['categories']) ? $_GET['categories'] : null;
        
        if (isset($_GET['id'])) {
            $stmt = $conn->prepare("SELECT d.id, d.name, d.unit_id, d.category, d.case_id, unit.name as unit_name, d.created_at FROM dokumen d LEFT JOIN unit unit ON d.unit_id = unit.id WHERE d.id = :id");
            $stmt->bindParam(':id', $_GET['id']);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($result) {
                // Fetch associated units and names
                $stmtUnits = $conn->prepare("SELECT u.name FROM dokumen_unit_mapping m JOIN unit u ON m.unit_id = u.id WHERE m.dokumen_id = ?");
                $stmtUnits->execute([$_GET['id']]);
                $result['units'] = $stmtUnits->fetchAll(PDO::FETCH_COLUMN);

                $stmtIds = $conn->prepare("SELECT unit_id FROM dokumen_unit_mapping WHERE dokumen_id = ?");
                $stmtIds->execute([$_GET['id']]);
                $result['unit_ids'] = $stmtIds->fetchAll(PDO::FETCH_COLUMN);
                
                echo json_encode($result);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Not found"]);
            }
        }
        else {
            $sql = "SELECT d.id, d.name, d.unit_id, d.category, d.case_id, unit.name as unit_name, mc.name as case_name, d.created_at FROM dokumen d LEFT JOIN unit unit ON d.unit_id = unit.id LEFT JOIN master_case mc ON d.case_id = mc.id";
            $params = [];
            
            if ($categoryFilter) {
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
                    // Match literally 'Wajib', 'Formulir Wajib', 'Umum' in either case_id or mc.name or category
                    $conditions[] = "(d.case_id LIKE '%Wajib%' OR d.case_id LIKE '%Umum%' OR mc.name LIKE '%Wajib%' OR mc.name LIKE '%Umum%' OR d.category LIKE '%Wajib%' OR d.category LIKE '%Umum%')";
                }
                
                if (!empty($otherCases)) {
                    $placeholders = str_repeat('?,', count($otherCases) - 1) . '?';
                    $conditions[] = "(mc.name IN ($placeholders) OR d.case_id IN ($placeholders) OR d.category IN ($placeholders))";
                    $params = array_merge($params, $otherCases, $otherCases, $otherCases);
                }
                
                if (!empty($conditions)) {
                    $sql .= " WHERE " . implode(' OR ', $conditions);
                } else {
                    // If filter is passed but somehow empty conditions, force no match
                    $sql .= " WHERE 1=0";
                }
            }
            
            $sql .= " ORDER BY d.id ASC";
            $stmt = $conn->prepare($sql);
            $stmt->execute($params);
            $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // For each document, fetch its multi-units
            foreach ($result as &$row) {
                $stmtUnits = $conn->prepare("SELECT u.name FROM dokumen_unit_mapping m JOIN unit u ON m.unit_id = u.id WHERE m.dokumen_id = ?");
                $stmtUnits->execute([$row['id']]);
                $row['units'] = $stmtUnits->fetchAll(PDO::FETCH_COLUMN);

                $stmtIds = $conn->prepare("SELECT unit_id FROM dokumen_unit_mapping WHERE dokumen_id = ?");
                $stmtIds->execute([$row['id']]);
                $row['unit_ids'] = $stmtIds->fetchAll(PDO::FETCH_COLUMN);
            }
            
            echo json_encode($result);
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->name)) {
            $conn->beginTransaction();
            try {
                $stmt = $conn->prepare("INSERT INTO dokumen (id, name, unit_id, category, case_id) VALUES (:id, :name, :unit_id, :category, :case_id)");
                
                $id = $data->id;
                $name = $data->name;
                $firstUnit = !empty($data->unit_ids) ? $data->unit_ids[0] : null;
                $category = isset($data->category) ? $data->category : null;
                $case_id = isset($data->case_id) && $data->case_id !== '' ? $data->case_id : null;

                // Validate if case_id exists in master_case
                if ($case_id !== null) {
                    $checkCase = $conn->prepare("SELECT id FROM master_case WHERE id = ?");
                    $checkCase->execute([$case_id]);
                    if ($checkCase->rowCount() === 0) {
                        $case_id = null; // Reset to null if case does not exist to avoid FK error
                    }
                }

                $stmt->bindParam(':id', $id);
                $stmt->bindParam(':name', $name);
                $stmt->bindParam(':unit_id', $firstUnit);
                $stmt->bindParam(':category', $category);
                $stmt->bindParam(':case_id', $case_id);
                
                $stmt->execute();

                if (!empty($data->unit_ids)) {
                    $stmtMap = $conn->prepare("INSERT IGNORE INTO dokumen_unit_mapping (dokumen_id, unit_id) VALUES (?, ?)");
                    foreach ($data->unit_ids as $uid) {
                        $stmtMap->execute([$id, $uid]);
                    }
                }

                $conn->commit();
                http_response_code(201);
                echo json_encode(["message" => "Dokumen created successfully."]);
            } catch (Exception $e) {
                $conn->rollBack();
                http_response_code(503);
                echo json_encode(["message" => "Unable to create dokumen: " . $e->getMessage()]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID and name are required."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->name)) {
            $conn->beginTransaction();
            try {
                $stmt = $conn->prepare("UPDATE dokumen SET name = :name, unit_id = :unit_id, category = :category, case_id = :case_id WHERE id = :id");
                
                $id = $data->id;
                $name = $data->name;
                $firstUnit = !empty($data->unit_ids) ? $data->unit_ids[0] : null;
                $category = isset($data->category) ? $data->category : null;
                $case_id = isset($data->case_id) && $data->case_id !== '' ? $data->case_id : null;

                // Validate if case_id exists in master_case
                if ($case_id !== null) {
                    $checkCase = $conn->prepare("SELECT id FROM master_case WHERE id = ?");
                    $checkCase->execute([$case_id]);
                    if ($checkCase->rowCount() === 0) {
                        $case_id = null; // Reset to null if case does not exist to avoid FK error
                    }
                }

                $stmt->bindParam(':id', $id);
                $stmt->bindParam(':name', $name);
                $stmt->bindParam(':unit_id', $firstUnit);
                $stmt->bindParam(':category', $category);
                $stmt->bindParam(':case_id', $case_id);
                
                $stmt->execute();

                if ($stmt->rowCount() === 0) {
                    // Check if the record actually exists, it might just be an update with identical data
                    $check = $conn->prepare("SELECT id FROM dokumen WHERE id = ?");
                    $check->execute([$id]);
                    if ($check->rowCount() === 0) {
                         throw new Exception("Record not found for update.");
                    }
                }

                // Refresh mapping
                $conn->prepare("DELETE FROM dokumen_unit_mapping WHERE dokumen_id = ?")->execute([$data->id]);
                if (!empty($data->unit_ids)) {
                    $stmtMap = $conn->prepare("INSERT IGNORE INTO dokumen_unit_mapping (dokumen_id, unit_id) VALUES (?, ?)");
                    foreach ($data->unit_ids as $uid) {
                        $stmtMap->execute([$data->id, $uid]);
                    }
                }

                $conn->commit();
                http_response_code(200);
                echo json_encode(["message" => "Dokumen updated."]);
            } catch (Exception $e) {
                $conn->rollBack();
                // We use 404 to signify it needs an insert instead of 503 generic error.
                http_response_code($e->getMessage() === "Record not found for update." ? 404 : 503);
                echo json_encode(["message" => "Unable to update dokumen: " . $e->getMessage()]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'DELETE':
        $id = isset($data->id) ? $data->id : (isset($_GET['id']) ? $_GET['id'] : null);
        if ($id) {
            $stmt = $conn->prepare("DELETE FROM dokumen WHERE id = :id");
            $stmt->bindParam(':id', $id);
            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Dokumen deleted."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete dokumen."]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID is required."]);
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(["message" => "Method not allowed"]);
        break;
}
?>
