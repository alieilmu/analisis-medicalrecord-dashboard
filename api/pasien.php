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
            $stmt = $conn->prepare("SELECT id, name, tgl_lahir, jk, status_pernikahan, title, alamat, created_at FROM pasien WHERE id = :id");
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
            $stmt = $conn->prepare("SELECT id, name, tgl_lahir, jk, status_pernikahan, title, alamat, created_at FROM pasien ORDER BY created_at DESC");
            $stmt->execute();
            $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($result);
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->name) && !empty($data->tgl_lahir) && !empty($data->jk) && !empty($data->status_pernikahan)) {
            // Removed ID format validation

            $stmt = $conn->prepare("INSERT INTO pasien (id, name, tgl_lahir, jk, status_pernikahan, title, alamat) VALUES (:id, :name, :tgl_lahir, :jk, :status_pernikahan, :title, :alamat)");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':tgl_lahir', $data->tgl_lahir);
            $stmt->bindParam(':jk', $data->jk);
            $stmt->bindParam(':status_pernikahan', $data->status_pernikahan);
            $stmt->bindParam(':title', $data->title);
            $stmt->bindParam(':alamat', $data->alamat);

            try {
                if ($stmt->execute()) {
                    http_response_code(201);
                    echo json_encode(["message" => "Pasien created successfully."]);
                }
                else {
                    $errorInfo = $stmt->errorInfo();
                    http_response_code(503);
                    echo json_encode(["message" => "Unable to create pasien.", "error" => $errorInfo[2]]);
                }
            }
            catch (PDOException $e) {
                http_response_code(503);
                echo json_encode(["message" => "Database error.", "error" => $e->getMessage()]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID, name, tgl_lahir, and jk are required."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->name) && !empty($data->tgl_lahir) && !empty($data->jk) && !empty($data->status_pernikahan)) {
            // Removed ID format validation

            $stmt = $conn->prepare("UPDATE pasien SET name = :name, tgl_lahir = :tgl_lahir, jk = :jk, status_pernikahan = :status_pernikahan, title = :title, alamat = :alamat WHERE id = :id");
            $stmt->bindParam(':id', $data->id);
            $stmt->bindParam(':name', $data->name);
            $stmt->bindParam(':tgl_lahir', $data->tgl_lahir);
            $stmt->bindParam(':jk', $data->jk);
            $stmt->bindParam(':status_pernikahan', $data->status_pernikahan);
            $stmt->bindParam(':title', $data->title);
            $stmt->bindParam(':alamat', $data->alamat);

            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Pasien updated."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to update pasien."]);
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
            $stmt = $conn->prepare("DELETE FROM pasien WHERE id = :id");
            $stmt->bindParam(':id', $id);
            if ($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["message" => "Pasien deleted."]);
            }
            else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete pasien."]);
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
