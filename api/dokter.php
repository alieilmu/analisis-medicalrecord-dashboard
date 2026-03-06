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
            $stmt = $conn->prepare("SELECT d.id, p.name, p.title, d.spesialis, d.divisi_id, divi.name as divisi_name, d.created_at FROM dokter d JOIN pasien p ON d.id = p.id LEFT JOIN divisi divi ON d.divisi_id = divi.id WHERE d.id = :id");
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
            $stmt = $conn->prepare("SELECT d.id, p.name, p.title, d.spesialis, d.divisi_id, divi.name as divisi_name, d.created_at FROM dokter d JOIN pasien p ON d.id = p.id LEFT JOIN divisi divi ON d.divisi_id = divi.id ORDER BY d.created_at DESC");
            $stmt->execute();
            $result = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($result);
        }
        break;

    case 'POST':
        if (!empty($data->id) && !empty($data->spesialis) && !empty($data->divisi_id)) {
            try {
                $conn->beginTransaction();

                // 1. Insert ke tabel Dokter
                $stmt = $conn->prepare("INSERT INTO dokter (id, spesialis, divisi_id) VALUES (:id, :spesialis, :divisi_id)");
                $stmt->bindParam(':id', $data->id);
                $stmt->bindParam(':spesialis', $data->spesialis);
                $stmt->bindParam(':divisi_id', $data->divisi_id);
                $stmt->execute();

                // 2. Update tabel Pasien status is_doctor dan title
                $title = strpos(strtolower($data->spesialis), 'gigi') !== false ? 'drg' : 'dr';
                $stmt2 = $conn->prepare("UPDATE pasien SET is_doctor = true, title = :title WHERE id = :id");
                $stmt2->bindParam(':title', $title);
                $stmt2->bindParam(':id', $data->id);
                $stmt2->execute();

                $conn->commit();
                http_response_code(201);
                echo json_encode(["message" => "Dokter created successfully."]);
            }
            catch (PDOException $e) {
                $conn->rollBack();
                http_response_code(503);
                echo json_encode(["message" => "Unable to create dokter.", "error" => $e->getMessage()]);
            }
        }
        else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data. ID, spesialis, and divisi_id are required."]);
        }
        break;

    case 'PUT':
        if (!empty($data->id) && !empty($data->spesialis) && !empty($data->divisi_id)) {
            try {
                $conn->beginTransaction();

                $stmt = $conn->prepare("UPDATE dokter SET spesialis = :spesialis, divisi_id = :divisi_id WHERE id = :id");
                $stmt->bindParam(':id', $data->id);
                $stmt->bindParam(':spesialis', $data->spesialis);
                $stmt->bindParam(':divisi_id', $data->divisi_id);
                $stmt->execute();

                // Update title jika spesialis berubah
                $title = strpos(strtolower($data->spesialis), 'gigi') !== false ? 'drg' : 'dr';
                $stmt2 = $conn->prepare("UPDATE pasien SET title = :title WHERE id = :id");
                $stmt2->bindParam(':title', $title);
                $stmt2->bindParam(':id', $data->id);
                $stmt2->execute();

                $conn->commit();
                http_response_code(200);
                echo json_encode(["message" => "Dokter updated."]);
            }
            catch (PDOException $e) {
                $conn->rollBack();
                http_response_code(503);
                echo json_encode(["message" => "Unable to update dokter."]);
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
            try {
                $conn->beginTransaction();

                $stmt = $conn->prepare("DELETE FROM dokter WHERE id = :id");
                $stmt->bindParam(':id', $id);
                $stmt->execute();

                // Kembalikan is_doctor jadi false dan title kosong/atau dibiarkan diupdate kembali manual
                $stmt2 = $conn->prepare("UPDATE pasien SET is_doctor = false WHERE id = :id");
                $stmt2->bindParam(':id', $id);
                $stmt2->execute();

                $conn->commit();
                http_response_code(200);
                echo json_encode(["message" => "Dokter deleted."]);
            }
            catch (PDOException $e) {
                $conn->rollBack();
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete dokter.", "error" => $e->getMessage()]);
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
