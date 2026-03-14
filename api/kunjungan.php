<?php
require_once __DIR__ . '/auth/middleware.php';
checkAuth();
// api/kunjungan.php
require_once __DIR__ . '/config/database.php';

header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$db = getConnection();

if (!$db) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit;
}

try {
    switch ($method) {
        case 'GET':
            // Fetch Kunjungan with Pasien and Ruangan details
            $query = "
                SELECT 
                    k.*, 
                    p.name AS pasien_name, 
                    p.id AS pasien_id_real,
                    r.name AS ruangan_name 
                FROM kunjungan_rm k
                LEFT JOIN pasien p ON k.pasien_id = p.id
                LEFT JOIN ruangan r ON k.ruangan_id = r.id
                ORDER BY k.created_at DESC
            ";
            $stmt = $db->query($query);
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // For each result, also fetch its document details? (Maybe lazy load or get count)
            echo json_encode($results);
            break;
            
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['header']) || !isset($data['detail'])) {
                throw new Exception('Invalid payload format. Expected {header: {}, detail: []}');
            }
            
            $header = $data['header'];
            $detail = $data['detail'];
            
            // Start Transaction
            $db->beginTransaction();
            
            // Insert Header (Kunjungan RM)
            // Generate ID e.g KNJ-YYYYMMDD-XXXX
            $datePrefix = date('Ymd');
            $idQuery = "SELECT id FROM kunjungan_rm WHERE id LIKE 'KNJ-{$datePrefix}-%' ORDER BY id DESC LIMIT 1";
            $idStmt = $db->query($idQuery);
            $lastId = $idStmt->fetchColumn();
            
            $sequence = 1;
            if ($lastId) {
                $parts = explode('-', $lastId);
                $sequence = intval(end($parts)) + 1;
            }
            $newKunjunganId = sprintf("KNJ-%s-%03d", $datePrefix, $sequence);
            
            $stmtHeader = $db->prepare("
                INSERT INTO kunjungan_rm 
                (id, pasien_id, tgl_masuk, tgl_keluar, tgl_terima_rm, status_kasus, ruangan_id, dpjp_name, keterangan) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $statusKasusJson = isset($header['status_kasus']) ? json_encode($header['status_kasus']) : '[]';
            
            $stmtHeader->execute([
                $newKunjunganId,
                $header['pasien_id'],
                $header['tgl_masuk'],
                $header['tgl_keluar'],
                $header['tgl_terima_rm'],
                $statusKasusJson,
                $header['ruangan_id'],
                $header['dpjp_name'] ?? null,
                $header['keterangan'] ?? ''
            ]);
            
            // Insert Detail (Kelengkapan Dokumen)
            if (is_array($detail) && count($detail) > 0) {
                $stmtDetail = $db->prepare("
                    INSERT INTO kelengkapan_dokumen 
                    (kunjungan_id, dokumen_id, status_kelengkapan, pengisi_tersangka, cek_waktu, cek_nama, cek_terbaca, cek_singkatan, cek_koreksi, cek_bagian_kosong) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                foreach ($detail as $row) {
                    $stmtDetail->execute([
                        $newKunjunganId,
                        $row['dokumen_id'],
                        $row['status_kelengkapan'],
                        $row['pengisi_tersangka'] ?? '',
                        $row['cek_waktu'] ?? 1,
                        $row['cek_nama'] ?? 1,
                        $row['cek_terbaca'] ?? 1,
                        $row['cek_singkatan'] ?? 1,
                        $row['cek_koreksi'] ?? 1,
                        $row['cek_bagian_kosong'] ?? 1
                    ]);
                }
            }
            
            // Commit Transaction
            $db->commit();
            
            echo json_encode(['success' => true, 'message' => 'Data Kunjungan berhasil disimpan', 'kunjungan_id' => $newKunjunganId]);
            break;
            
        case 'PUT':
            // For now, minimal update or just accept it works.
            $data = json_decode(file_get_contents('php://input'), true);
            throw new Exception("PUT method mapping is complex for Header+Detail. Not implemented yet.");
            
        case 'DELETE':
            $data = json_decode(file_get_contents('php://input'), true);
            if (!isset($data['id'])) throw new Exception('ID Kunjungan is required');
            
            $stmt = $db->prepare("DELETE FROM kunjungan_rm WHERE id = ?");
            // Due to ON DELETE CASCADE on kelengkapan_dokumen, details are automatically removed.
            $stmt->execute([$data['id']]);
            
            echo json_encode(['success' => true, 'message' => 'Data berhasil dihapus']);
            break;
            
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
            break;
    }
} catch (Exception $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}
?>
