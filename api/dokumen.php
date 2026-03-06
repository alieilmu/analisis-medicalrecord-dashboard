<?php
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
            $stmt = $conn->prepare("SELECT d.id, d.name, d.divisi_id, divi.name as divisi_name, d.created_at FROM dokumen d LEFT JOIN divisi divi ON d.divisi_id = divi.id WHERE d.id = :id");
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
            $stmt = $conn->prepare("SELECT d.id, d.name, d.divisi_id, divi.name as divisi_name, d.created_at FROM dokumen d LEFT JOIN divisi divi ON d.divisi_id = divi.id ORDER BY d.created_at DESC");
            $stmt->execute();
            $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($result);
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->name) && !empty($data->divisi_id)) {
            $stmt = $conn->prepare("INSERT INTO dokumen (id, name, divisi_id) VALUES (:id, :name, :divisi_id)");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':divisi_id', $data->divisi_id);

            if ($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "Dokumen created successfully."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create dokumen."]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID, name, and divisi_id are required."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->name) && !empty($data->divisi_id)) {
            $stmt = $conn->prepare("UPDATE dokumen SET name = :name, divisi_id = :divisi_id WHERE id = :id");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':divisi_id', $data->divisi_id);

            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Dokumen updated."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to update dokumen."]);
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
