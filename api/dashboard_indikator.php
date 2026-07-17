<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');
    $month = isset($_GET['month']) && $_GET['month'] !== '' ? (int)$_GET['month'] : null;

    // Get all documents completeness data grouped by document, month
    $sql = "SELECT 
                d.id as dokumen_id,
                d.name as name,
                MONTH(k.tgl_keluar) as m,
                COUNT(kd.id) as total_doc,
                SUM(CASE WHEN kd.status_kelengkapan = 'Lengkap' THEN 1 ELSE 0 END) as total_lengkap,
                SUM(CASE WHEN kd.status_kelengkapan IN ('Belum Lengkap', 'Tidak Ada') THEN 1 ELSE 0 END) as total_incomplete
            FROM kelengkapan_dokumen kd
            JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
            JOIN dokumen d ON kd.dokumen_id = d.id
            WHERE YEAR(k.tgl_keluar) = :year
            AND d.case_id = 'WJB'
            " . ($month ? "AND MONTH(k.tgl_keluar) = :month" : "") . "
            GROUP BY d.id, d.name, MONTH(k.tgl_keluar)";

    $stmt = $db->prepare($sql);
    $params = [':year' => $year];
    if ($month) {
        $params[':month'] = $month;
    }
    $stmt->execute($params);
    $rawMetrics = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Reorganize data: Document -> Monthly Percentages & Global Incomplete Count
    $docsData = [];
    foreach($rawMetrics as $row) {
        $id = $row['dokumen_id'];
        $m = (int)$row['m'];
        if (!isset($docsData[$id])) {
            $docsData[$id] = [
                'name' => $row['name'],
                'total_incomplete' => 0,
                'months' => array_fill(1, 12, ['total' => 0, 'lengkap' => 0])
            ];
        }
        
        $docsData[$id]['total_incomplete'] += (int)$row['total_incomplete'];
        $docsData[$id]['months'][$m]['total'] += (int)$row['total_doc'];
        $docsData[$id]['months'][$m]['lengkap'] += (int)$row['total_lengkap'];
    }

    // Compute monthly values & completeness ratio for each WJB document first,
    // then rank by lowest completeness (not raw incomplete count) so the
    // ranking stays correct whichever period (year or a single month) is selected.
    $formattedData = [];
    foreach($docsData as $doc) {
        $values = [];
        $totalDocsYear = 0;
        $totalLengkapYear = 0;

        for($m=1; $m<=12; $m++) {
            $monthData = $doc['months'][$m];
            $totalDocsYear += $monthData['total'];
            $totalLengkapYear += $monthData['lengkap'];

            if ($monthData['total'] > 0) {
                $values[] = round(($monthData['lengkap'] / $monthData['total']) * 100);
            } else {
                $values[] = 0; // Or null, depending on preference
            }
        }

        $ratio = $totalDocsYear > 0 ? ($totalLengkapYear / $totalDocsYear) : 0;

        $formattedData[] = [
            'name' => $doc['name'],
            'values' => $values,
            'avg' => round($ratio * 100),
            'incomplete' => $doc['total_incomplete'],
            '_ratio' => $ratio
        ];
    }

    // Lowest completeness first; tie-break by higher incomplete count
    usort($formattedData, function($a, $b) {
        if ($a['_ratio'] !== $b['_ratio']) return $a['_ratio'] <=> $b['_ratio'];
        return $b['incomplete'] - $a['incomplete'];
    });

    // Show only the 10 worst-performing mandatory documents
    $formattedData = array_slice($formattedData, 0, 10);
    foreach ($formattedData as &$row) {
        unset($row['_ratio']);
    }
    unset($row);

    echo json_encode([
        'status' => 'success',
        'data' => $formattedData
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
?>
