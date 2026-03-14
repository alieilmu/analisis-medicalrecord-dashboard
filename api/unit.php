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
        if (isset($_GET['id'])) {
            $stmt = $conn->prepare("SELECT id, name, deskripsi, created_at FROM unit WHERE id = :id");
            $stmt->bindParam(':id', $_GET['id']);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($result)
                echo json_encode($result);
            else {
                http_response_code(404);
                echo json_encode(["message" => "Not found"]);
            }
        }
        else {
            $stmt = $conn->prepare("SELECT id, name, deskripsi, created_at FROM unit ORDER BY created_at DESC");
            $stmt->execute();
            $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($result);
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->name)) {
            $stmt = $conn->prepare("INSERT INTO unit (id, name, deskripsi) VALUES (:id, :name, :deskripsi)");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':deskripsi', $data->deskripsi);
            if ($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "Unit created successfully."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create unit."]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID and name are required."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->name)) {
            $stmt = $conn->prepare("UPDATE unit SET name = :name, deskripsi = :deskripsi WHERE id = :id");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':deskripsi', $data->deskripsi);
            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Unit updated."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to update unit."]);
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
            $stmt = $conn->prepare("DELETE FROM unit WHERE id = :id");
            $stmt->bindParam(':id', $id);
            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Unit deleted."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete unit. Make sure it's not referenced by other tables."]);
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
