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
            // 1. Fetch Single Kunjungan by ID
            if (isset($_GET['id'])) {
                $stmt = $db->prepare("
                    SELECT k.*, p.name AS pasien_name, p.id AS pasien_id_real, r.name AS ruangan_name 
                    FROM kunjungan_rm k
                    LEFT JOIN pasien p ON k.pasien_id = p.id
                    LEFT JOIN ruangan r ON k.ruangan_id = r.id
                    WHERE k.id = ?
                ");
                $stmt->execute([$_GET['id']]);
                $item = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($item) {
                    // Fetch Details
                    $stmtD = $db->prepare("SELECT kd.*, d.name AS dokumen_name FROM kelengkapan_dokumen kd LEFT JOIN dokumen d ON kd.dokumen_id = d.id WHERE kd.kunjungan_id = ?");
                    $stmtD->execute([$_GET['id']]);
                    $item['dokumen_detail'] = $stmtD->fetchAll(PDO::FETCH_ASSOC);
                    
                    // Decode arrays
                    $item['status_kasus'] = json_decode($item['status_kasus'] ?? '[]', true) ?: $item['status_kasus'];
                    $item['dokter_terlibat'] = json_decode($item['dokter_terlibat'] ?? '[]', true) ?: $item['dokter_terlibat'];
                }
                
                echo json_encode($item);
                break;
            }

            // 2. Fetch List with Pagination
            $startDate = $_GET['startDate'] ?? null;
            $endDate = $_GET['endDate'] ?? null;
            $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
            $limit = isset($_GET['limit']) ? max(1, intval($_GET['limit'])) : 10;
            $offset = ($page - 1) * $limit;
            
            $search = $_GET['search'] ?? null;
            $status = $_GET['status'] ?? null;
            
            // Generate Count Query for Pagination
            $countQuery = "SELECT COUNT(*) FROM kunjungan_rm k LEFT JOIN pasien p ON k.pasien_id = p.id WHERE 1=1";
            $countParams = [];
            if ($startDate && $endDate) {
                $countQuery .= " AND DATE(k.tgl_keluar) BETWEEN ? AND ?";
                $countParams[] = $startDate;
                $countParams[] = $endDate;
            }
            if ($search) {
                $countQuery .= " AND (p.name LIKE ? OR k.id LIKE ?)";
                $countParams[] = "%$search%";
                $countParams[] = "%$search%";
            }
            $excludeDmr = isset($_GET['exclude_dmr']) ? $_GET['exclude_dmr'] === '1' : false;

            if ($excludeDmr) {
                // If excluding DMR, we filter out incomplete docs that are > 30 days from tgl_keluar
                $countQuery .= " AND NOT (k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY))";
            }

            if ($status === 'Diarsip') {
                $countQuery .= " AND k.status_kunjungan = 'Diarsip'";
            } elseif ($status === 'DMR') {
                $countQuery .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
            } elseif ($status === 'Dikembalikan') {
                $countQuery .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 25 DAY)";
            } elseif ($status === 'Review') {
                $countQuery .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 25 DAY)";
            } elseif ($status === 'Lengkap') {
                $countQuery .= " AND k.status_kunjungan != 'Diarsip' AND NOT EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada'))";
            }
            $stmtCount = $db->prepare($countQuery);
            $stmtCount->execute($countParams);
            $totalCount = $stmtCount->fetchColumn();

            $query = "
                SELECT 
                    k.*, 
                    p.name AS pasien_name, 
                    p.id AS pasien_id_real,
                    r.name AS ruangan_name 
                FROM kunjungan_rm k
                LEFT JOIN pasien p ON k.pasien_id = p.id
                LEFT JOIN ruangan r ON k.ruangan_id = r.id
                WHERE 1=1
            ";
            
            $params = [];
            if ($startDate && $endDate) {
                // Filter by tgl_keluar (Tanggal Kunjungan) as requested
                $query .= " AND DATE(k.tgl_keluar) BETWEEN ? AND ?";
                $params[] = $startDate;
                $params[] = $endDate;
            }
            if ($search) {
                $query .= " AND (p.name LIKE ? OR k.id LIKE ?)";
                $params[] = "%$search%";
                $params[] = "%$search%";
            }
            if ($excludeDmr) {
                // Same exclusion for the main query
                $query .= " AND NOT (k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY))";
            }

            if ($status === 'Diarsip') {
                $query .= " AND k.status_kunjungan = 'Diarsip'";
            } elseif ($status === 'DMR') {
                $query .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY)";
            } elseif ($status === 'Dikembalikan') {
                $query .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 25 DAY)";
            } elseif ($status === 'Review') {
                $query .= " AND k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 25 DAY)";
            } elseif ($status === 'Lengkap') {
                $query .= " AND k.status_kunjungan != 'Diarsip' AND NOT EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada'))";
            }
            
            $sortBy = $_GET['sortBy'] ?? 'priority';
            $sortOrder = strtoupper($_GET['sortOrder'] ?? 'ASC');
            if (!in_array($sortOrder, ['ASC', 'DESC'])) $sortOrder = 'ASC';
            
            // Priority: DMR (0) > Masa Tenggang (1) > Dikembalikan (2) > Lengkap (3) > Diarsip (4)
            $priorityExpr = "
                CASE 
                    WHEN k.status_kunjungan = 'Diarsip' THEN 4
                    WHEN NOT EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) THEN 3
                    WHEN DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 0
                    WHEN DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 25 DAY) THEN 1
                    ELSE 2
                END
            ";
            
            $validSortColumns = [
                'created_at' => 'k.created_at',
                'nama_pasien' => 'p.name',
                'tgl_keluar' => 'k.tgl_keluar',
                'status' => 'k.status_kunjungan',
                'priority' => "$priorityExpr $sortOrder, k.created_at ASC"
            ];
            
            if ($sortBy === 'priority') {
                $query .= " ORDER BY " . $validSortColumns['priority'] . " LIMIT ? OFFSET ?";
            } else {
                $sortCol = $validSortColumns[$sortBy] ?? 'k.created_at';
                $query .= " ORDER BY $sortCol $sortOrder LIMIT ? OFFSET ?";
            }
            $params[] = $limit;
            $params[] = $offset;
            
            // To pass parameters mixed with LIMIT correctly in PDO, we need to bind them.
            $stmt = $db->prepare($query);
            foreach ($params as $key => $val) {
                if (is_int($val)) {
                    $stmt->bindValue($key + 1, $val, PDO::PARAM_INT);
                } else {
                    $stmt->bindValue($key + 1, $val);
                }
            }
            $stmt->execute();
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $stmtDetail = $db->prepare("
                SELECT 
                    kd.*, 
                    d.name AS dokumen_name 
                FROM kelengkapan_dokumen kd
                LEFT JOIN dokumen d ON kd.dokumen_id = d.id 
                WHERE kd.kunjungan_id = ?
            ");
            
            foreach ($results as &$row) {
                // Ensure array fields are decoded if they were json (though we used impled strings in PUT)
                // If they are regular strings, json_decode will return null, so we handle it.
                $decodedKasus = json_decode($row['status_kasus'] ?? '[]', true);
                $row['status_kasus'] = $decodedKasus !== null ? $decodedKasus : $row['status_kasus'];
                
                $decodedDokter = json_decode($row['dokter_terlibat'] ?? '[]', true);
                $row['dokter_terlibat'] = $decodedDokter !== null ? $decodedDokter : $row['dokter_terlibat'];
                
                $stmtDetail->execute([$row['id']]);
                $row['dokumen_detail'] = $stmtDetail->fetchAll(PDO::FETCH_ASSOC);
            }
            
            // Fetch Global Stats for the specified period
            $statsQuery = "
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN k.status_kunjungan = 'Diarsip' THEN 1 ELSE 0 END) as diarsip,
                    SUM(CASE WHEN k.status_kunjungan != 'Diarsip' AND NOT EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) THEN 1 ELSE 0 END) as lengkap,
                    SUM(CASE WHEN k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 25 DAY) THEN 1 ELSE 0 END) as dikembalikan,
                    SUM(CASE WHEN k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 25 DAY) THEN 1 ELSE 0 END) as masa_tenggang,
                    SUM(CASE WHEN k.status_kunjungan != 'Diarsip' AND EXISTS (SELECT 1 FROM kelengkapan_dokumen kd WHERE kd.kunjungan_id = k.id AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')) AND DATE(k.tgl_keluar) < DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as dmr
                FROM kunjungan_rm k
                WHERE 1=1
            ";
            $statsParams = [];
            if ($startDate && $endDate) {
                $statsQuery .= " AND DATE(k.tgl_keluar) BETWEEN ? AND ?";
                $statsParams[] = $startDate;
                $statsParams[] = $endDate;
            }
            $stmtStats = $db->prepare($statsQuery);
            $stmtStats->execute($statsParams);
            $periodStats = $stmtStats->fetch(PDO::FETCH_ASSOC);

            echo json_encode([
                'data' => $results,
                'stats' => $periodStats,
                'pagination' => [
                    'total' => $totalCount,
                    'page' => $page,
                    'limit' => $limit,
                    'totalPages' => ceil($totalCount / $limit)
                ]
            ]);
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
                (id, pasien_id, tgl_masuk, tgl_keluar, tgl_terima_rm, status_kasus, ruangan_id, dpjp_name, dokter_terlibat, keterangan, petugas_rm, status_kunjungan) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Baru')
            ");
            
            $statusKasusJson = isset($header['status_kasus']) ? json_encode($header['status_kasus']) : '[]';
            $dokterTerlibatJson = isset($header['dokter_terlibat']) ? json_encode($header['dokter_terlibat']) : '[]';
            
            $stmtHeader->execute([
                $newKunjunganId,
                $header['pasien_id'],
                $header['tgl_masuk'],
                $header['tgl_keluar'],
                $header['tgl_terima_rm'],
                $statusKasusJson,
                $header['ruangan_id'],
                $header['dpjp_name'] ?? null,
                $dokterTerlibatJson,
                $header['keterangan'] ?? '',
                $_SESSION['name'] ?? 'Petugas Anonim'
            ]);
            
            // Insert Detail (Kelengkapan Dokumen)
            if (is_array($detail) && count($detail) > 0) {
                $stmtDetail = $db->prepare("
                    INSERT INTO kelengkapan_dokumen 
                    (kunjungan_id, dokumen_id, status_kelengkapan, pengisi_tersangka, cek_idt, cek_waktu, cek_nama, cek_tdok, cek_tper, cek_tpas, cek_terbaca, cek_singkatan, cek_koreksi, cek_bagian_kosong) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                foreach ($detail as $row) {
                    $stmtDetail->execute([
                        $newKunjunganId,
                        $row['dokumen_id'],
                        $row['status_kelengkapan'],
                        $row['pengisi_tersangka'] ?? '',
                        $row['cek_idt'] ?? 1,
                        $row['cek_waktu'] ?? 1,
                        $row['cek_nama'] ?? 1,
                        $row['cek_tdok'] ?? 1,
                        $row['cek_tper'] ?? 1,
                        $row['cek_tpas'] ?? 1,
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
            // Allow update of status_kunjungan (e.g. "Diarsip")
            $data = json_decode(file_get_contents('php://input'), true);
            if (!isset($data['id'])) throw new Exception('ID Kunjungan is required');
            
            if (isset($data['action']) && $data['action'] === 'archive') {
                $stmt = $db->prepare("UPDATE kunjungan_rm SET status_kunjungan = 'Diarsip' WHERE id = ?");
                $stmt->execute([$data['id']]);
                echo json_encode(['success' => true, 'message' => 'Kunjungan diarsipkan']);
                break;
            }

            if (isset($data['action']) && $data['action'] === 'unarchive') {
                $stmt = $db->prepare("UPDATE kunjungan_rm SET status_kunjungan = 'Baru' WHERE id = ?");
                $stmt->execute([$data['id']]);
                echo json_encode(['success' => true, 'message' => 'Kunjungan berhasil dibatalkan arsip']);
                break;
            }

            if (isset($data['action']) && $data['action'] === 'fullUpdate') {
                $header = $data['header'];
                $details = $data['detail'];
                
                $db->beginTransaction();
                try {
                    // Update header (keeping RM and Dates immutable as requested)
                    $stmt = $db->prepare("UPDATE kunjungan_rm SET 
                                            ruangan_id = ?, 
                                            dpjp_name = ?, 
                                            dokter_terlibat = ?, 
                                            status_kasus = ?, 
                                            keterangan = ?,
                                            petugas_rm = ?
                                          WHERE id = ?");
                    $stmt->execute([
                        $header['ruangan_id'],
                        $header['dpjp_name'],
                        is_array($header['dokter_terlibat']) ? implode(', ', $header['dokter_terlibat']) : $header['dokter_terlibat'],
                        is_array($header['status_kasus']) ? implode(', ', $header['status_kasus']) : $header['status_kasus'],
                        $header['keterangan'] ?? '',
                        $_SESSION['name'] ?? 'Petugas Anonim',
                        $data['id']
                    ]);

                    // Refresh details
                    $stmtDelete = $db->prepare("DELETE FROM kelengkapan_dokumen WHERE kunjungan_id = ?");
                    $stmtDelete->execute([$data['id']]);

                    $stmtInsert = $db->prepare("INSERT INTO kelengkapan_dokumen 
                        (kunjungan_id, dokumen_id, status_kelengkapan, pengisi_tersangka, cek_idt, cek_waktu, cek_nama, cek_tdok, cek_tper, cek_tpas, cek_terbaca, cek_singkatan, cek_koreksi, cek_bagian_kosong) 
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                    
                    foreach ($details as $row) {
                        $stmtInsert->execute([
                            $data['id'],
                            $row['dokumen_id'],
                            $row['status_kelengkapan'],
                            $row['pengisi_tersangka'],
                            $row['cek_idt'] ?? 1,
                            $row['cek_waktu'] ?? 1,
                            $row['cek_nama'] ?? 1,
                            $row['cek_tdok'] ?? 1,
                            $row['cek_tper'] ?? 1,
                            $row['cek_tpas'] ?? 1,
                            $row['cek_terbaca'] ?? 1,
                            $row['cek_singkatan'] ?? 1,
                            $row['cek_koreksi'] ?? 1,
                            $row['cek_bagian_kosong'] ?? 1
                        ]);
                    }

                    $db->commit();
                    echo json_encode(['success' => true, 'message' => 'Data Kunjungan berhasil diperbarui']);
                    break;
                } catch (Exception $e) {
                    $db->rollBack();
                    throw $e;
                }
            }

            if (isset($data['action']) && $data['action'] === 'updateHeader') {
                $body = $data['body'];
                $stmt = $db->prepare("UPDATE kunjungan_rm SET tgl_masuk = ?, tgl_keluar = ?, keterangan = ? WHERE id = ?");
                $stmt->execute([
                    $body['tgl_masuk'],
                    $body['tgl_keluar'] ?: null,
                    $body['keterangan'] ?? '',
                    $data['id']
                ]);
                echo json_encode(['success' => true, 'message' => 'Data Kunjungan diperbarui']);
                break;
            }
            
            throw new Exception("PUT method mapping not implemented generally.");
            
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
