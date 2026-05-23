<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');
    $month = isset($_GET['month']) && $_GET['month'] !== '' ? (int)$_GET['month'] : null;

    // Define the document mapping for the 4 charts
    $chartDocs = [
        'resumeMedis' => ['RM 4.15', 'RM 1.6'],
        'informedConsent' => ['RM 14.34', 'RM 14.43'],
        'laporanAnastesi' => ['RM 21.18'],
        'laporanOperasi' => ['RM 16.11', 'RM 16.16']
    ];

    // The 10 checklists and their display labels
    $checklists = [
        'cek_idt' => 'IDENTITAS PASIEN',
        'cek_waktu' => 'TANGGAL & WAKTU',
        'cek_terbaca' => 'TERBACA & TANPA CORETAN',
        'cek_singkatan' => 'SINGKATAN STANDAR',
        'cek_koreksi' => 'CARA KOREKSI BENAR',
        'cek_bagian_kosong' => 'TIDAK ADA BAGIAN KOSONG',
        'cek_tdok' => 'NAMA & TTD DOKTER',
        'cek_tper' => 'NAMA & TTD PERAWAT',
        'cek_tpas' => 'NAMA & TTD PASIEN',
        'cek_nama' => 'NAMA TERANG & GELAR'
    ];

    $response = [];

    // Base query template
    // We want to count how many times each checklist is 0 (false)
    $sqlTemplate = "
        SELECT 
            SUM(CASE WHEN kd.cek_idt = 0 THEN 1 ELSE 0 END) as cek_idt,
            SUM(CASE WHEN kd.cek_waktu = 0 THEN 1 ELSE 0 END) as cek_waktu,
            SUM(CASE WHEN kd.cek_terbaca = 0 THEN 1 ELSE 0 END) as cek_terbaca,
            SUM(CASE WHEN kd.cek_singkatan = 0 THEN 1 ELSE 0 END) as cek_singkatan,
            SUM(CASE WHEN kd.cek_koreksi = 0 THEN 1 ELSE 0 END) as cek_koreksi,
            SUM(CASE WHEN kd.cek_bagian_kosong = 0 THEN 1 ELSE 0 END) as cek_bagian_kosong,
            SUM(CASE WHEN kd.cek_tdok = 0 THEN 1 ELSE 0 END) as cek_tdok,
            SUM(CASE WHEN kd.cek_tper = 0 THEN 1 ELSE 0 END) as cek_tper,
            SUM(CASE WHEN kd.cek_tpas = 0 THEN 1 ELSE 0 END) as cek_tpas,
            SUM(CASE WHEN kd.cek_nama = 0 THEN 1 ELSE 0 END) as cek_nama
        FROM kelengkapan_dokumen kd
        JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
        WHERE YEAR(k.tgl_keluar) = ? 
        " . ($month ? "AND MONTH(k.tgl_keluar) = ? " : "") . "
        AND kd.dokumen_id IN (%s)
    ";

    foreach ($chartDocs as $chartKey => $docIds) {
        $placeholders = implode(',', array_fill(0, count($docIds), '?'));
        $sql = sprintf($sqlTemplate, $placeholders);
        
        $params = [$year];
        if ($month) {
            $params[] = $month;
        }
        $params = array_merge($params, $docIds);
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        // Build array of checklist counts
        $counts = [];
        if ($result) {
            foreach ($checklists as $column => $label) {
                // We only include it if there is at least 1 missing (or user wants all? 
                // "semakin banyak maka posisinya juga semakin atas".
                // Let's include all 10, then sort.
                $count = (int)$result[$column];
                $counts[] = [
                    'label' => $label,
                    'count' => $count
                ];
            }
        } else {
            foreach ($checklists as $column => $label) {
                $counts[] = ['label' => $label, 'count' => 0];
            }
        }

        // Sort by count DESC
        usort($counts, function($a, $b) {
            return $b['count'] - $a['count'];
        });

        // Split into labels and data arrays for Chart.js
        $labels = [];
        $data = [];
        foreach ($counts as $item) {
            $labels[] = $item['label'];
            $data[] = $item['count'];
        }

        $response[$chartKey] = [
            'labels' => $labels,
            'data' => $data
        ];
    }

    // Form Rekam Medis (Chart 5)
    // Count how many documents are incomplete ('Belum Lengkap' or 'Tidak Ada')
    $sqlFormulir = "
        SELECT d.name, COUNT(kd.id) as total_incomplete
        FROM kelengkapan_dokumen kd
        JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
        JOIN dokumen d ON kd.dokumen_id = d.id
        WHERE YEAR(k.tgl_keluar) = ?
        " . ($month ? "AND MONTH(k.tgl_keluar) = ? " : "") . "
        AND kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada')
        GROUP BY d.id, d.name
        ORDER BY total_incomplete ASC
    ";
    
    $paramsFormulir = [$year];
    if ($month) {
        $paramsFormulir[] = $month;
    }
    
    $stmtForm = $db->prepare($sqlFormulir);
    $stmtForm->execute($paramsFormulir);
    $formResult = $stmtForm->fetchAll(PDO::FETCH_ASSOC);
    
    $formLabels = [];
    $formData = [];
    
    // If we want to limit to top 15 most incomplete, we should sort DESC, limit 15, then reverse it.
    // Right now it's ASC, meaning least incomplete first.
    // Let's do it properly: get Top 15 most incomplete, then reverse for Chart.js display
    usort($formResult, function($a, $b) {
        return $b['total_incomplete'] - $a['total_incomplete'];
    });
    $formResult = array_slice($formResult, 0, 15);
    $formResult = array_reverse($formResult);
    
    foreach ($formResult as $row) {
        $formLabels[] = $row['name'];
        $formData[] = (int)$row['total_incomplete'];
    }
    
    $response['formulirRekamMedis'] = [
        'labels' => $formLabels,
        'data' => $formData
    ];

    echo json_encode([
        'status' => 'success',
        'data' => $response
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
?>
