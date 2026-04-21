<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();

    $month = isset($_GET['month']) ? (int)$_GET['month'] : (int)date('m');
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');

    $params = [':month' => $month, ':year' => $year];
    $whereClause = " AND MONTH(k.tgl_keluar) = :month AND YEAR(k.tgl_keluar) = :year ";

    // 1. UNIT RECAP
    $sqlUnit = "SELECT u.name, 
                COUNT(kd.id) as total,
                SUM(CASE WHEN kd.status_kelengkapan != 'Lengkap' THEN 1 ELSE 0 END) as incomplete
                FROM unit u
                LEFT JOIN kelengkapan_dokumen kd ON kd.pengisi_tersangka LIKE CONCAT('%', u.name, '%')
                LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
                WHERE (k.id IS NULL OR (1=1 $whereClause))
                GROUP BY u.name
                HAVING total > 0
                ORDER BY incomplete DESC";
    $stmtUnit = $db->prepare($sqlUnit);
    $stmtUnit->execute($params);
    $unitData = $stmtUnit->fetchAll(PDO::FETCH_ASSOC);

    // 2. DOCTOR RECAP
    $sqlDokter = "SELECT d.name, d.spesialis as ksm,
                  COUNT(kd.id) as total,
                  SUM(CASE WHEN kd.status_kelengkapan != 'Lengkap' THEN 1 ELSE 0 END) as incomplete
                  FROM dokter d
                  LEFT JOIN kelengkapan_dokumen kd ON kd.pengisi_tersangka LIKE CONCAT('%', d.name, '%')
                  LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
                  WHERE (k.id IS NULL OR (1=1 $whereClause))
                  GROUP BY d.name, d.spesialis
                  HAVING total > 0
                  ORDER BY incomplete DESC";
    $stmtDokter = $db->prepare($sqlDokter);
    $stmtDokter->execute($params);
    $dokterData = $stmtDokter->fetchAll(PDO::FETCH_ASSOC);

    // 3. KSM / SPECIALIST RECAP
    $sqlKSM = "SELECT 
               d.spesialis as name, 
               COUNT(kd.id) as total,
               SUM(CASE WHEN kd.status_kelengkapan != 'Lengkap' THEN 1 ELSE 0 END) as incomplete
               FROM dokter d
               LEFT JOIN kelengkapan_dokumen kd ON kd.pengisi_tersangka LIKE CONCAT('%', d.name, '%')
               LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
               WHERE (k.id IS NULL OR (1=1 $whereClause))
               GROUP BY d.spesialis
               HAVING total > 0
               ORDER BY incomplete DESC";
    $stmtKSM = $db->prepare($sqlKSM);
    $stmtKSM->execute($params);
    $ksmData = $stmtKSM->fetchAll(PDO::FETCH_ASSOC);

    // 4. GLOBAL SUMMARY
    $sqlTotal = "SELECT 
                 COUNT(kd.id) as total_docs,
                 SUM(CASE WHEN kd.status_kelengkapan != 'Lengkap' THEN 1 ELSE 0 END) as total_incomplete
                 FROM kelengkapan_dokumen kd
                 LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
                 WHERE (k.id IS NULL OR (1=1 $whereClause))";
    $stmtTotal = $db->prepare($sqlTotal);
    $stmtTotal->execute($params);
    $summaryData = $stmtTotal->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'status' => 'success',
        'data' => [
            'summary' => [
                'total_docs' => $summaryData['total_docs'] ?? 0,
                'total_incomplete' => $summaryData['total_incomplete'] ?? 0
            ],
            'unit' => $unitData,
            'dokter' => $dokterData,
            'ksm' => $ksmData
        ]
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
?>
