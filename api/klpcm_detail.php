<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();

    $month = isset($_GET['month']) ? (int)$_GET['month'] : (int)date('m');
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');
    $type = $_GET['type'] ?? 'unit'; // unit | dokter | ksm
    $name = trim($_GET['name'] ?? '');

    if ($name === '') {
        echo json_encode(['status' => 'error', 'message' => 'Nama tidak boleh kosong']);
        exit;
    }

    // For KSM, "name" is a spesialis — resolve it to the doctor names that belong to it,
    // since pengisi_tersangka only ever stores unit or doctor names.
    $targetNames = [$name];
    if ($type === 'ksm') {
        $stmtDoc = $db->prepare("SELECT name FROM dokter WHERE spesialis = ?");
        $stmtDoc->execute([$name]);
        $targetNames = $stmtDoc->fetchAll(PDO::FETCH_COLUMN);
    }
    $targetKeys = array_map(fn($n) => strtoupper(trim($n)), $targetNames);

    // Only documents that are NOT 'Lengkap' matter here — 'Belum Lengkap' and 'Tidak Ada'
    // are surfaced identically as a single "Belum Lengkap" note, per report requirements.
    $sql = "SELECT k.tgl_keluar, p.name as pasien_name, d.name as dokumen_name, kd.pengisi_tersangka
            FROM kelengkapan_dokumen kd
            JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
            JOIN pasien p ON k.pasien_id = p.id
            JOIN dokumen d ON kd.dokumen_id = d.id
            WHERE MONTH(k.tgl_keluar) = :month AND YEAR(k.tgl_keluar) = :year
              AND kd.status_kelengkapan != 'Lengkap'";
    $stmt = $db->prepare($sql);
    $stmt->execute([':month' => $month, ':year' => $year]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $result = [];
    foreach ($rows as $row) {
        if (empty($row['pengisi_tersangka'])) continue;
        $tokens = array_map(fn($t) => strtoupper(trim($t)), explode(',', $row['pengisi_tersangka']));
        if (array_intersect($targetKeys, $tokens)) {
            $result[] = [
                'tgl_keluar' => $row['tgl_keluar'],
                'pasien_name' => $row['pasien_name'],
                'dokumen_name' => $row['dokumen_name'],
                'status' => 'Belum Lengkap'
            ];
        }
    }

    usort($result, function ($a, $b) {
        return strcmp($b['tgl_keluar'], $a['tgl_keluar']);
    });

    echo json_encode(['status' => 'success', 'data' => $result]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
?>
