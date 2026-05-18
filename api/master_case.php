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
            $stmt = $conn->prepare("SELECT * FROM master_case WHERE id = :id");
            $stmt->bindParam(':id', $_GET['id']);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode($result ?: ["message" => "Not found"]);
        } else {
            $stmt = $conn->prepare("SELECT * FROM master_case ORDER BY name ASC");
            $stmt->execute();
            echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->name)) {
            $stmt = $conn->prepare("INSERT INTO master_case (id, name) VALUES (:id, :name)");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            if ($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "Case created successfully."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create case."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->name)) {
            $stmt = $conn->prepare("UPDATE master_case SET name = :name WHERE id = :id");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            if ($stmt->execute()) {
                echo json_encode(["message" => "Case updated."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to update case."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'DELETE':
        $id = isset($data->id) ? $data->id : (isset($_GET['id']) ? $_GET['id'] : null);
        if ($id) {
            $stmt = $conn->prepare("DELETE FROM master_case WHERE id = :id");
            $stmt->bindParam(':id', $id);
            if ($stmt->execute()) {
                echo json_encode(["message" => "Case deleted."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete case."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "ID required."]);
        }
        break;

    default:
        http_response_code(405);
        echo json_encode(["message" => "Method not allowed"]);
        break;
}
?>
