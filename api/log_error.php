<?php
$data = file_get_contents("php://input");
if ($data) {
    file_put_contents(__DIR__ . '/../debug_log.txt', $data . "\n", FILE_APPEND);
}
http_response_code(200);
echo json_encode(["status" => "ok"]);
?>
