<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');

    // Query 1: Global metrics per month
    // GANTI MENJADI KODE INI:
$sql1 = "SELECT 
            COALESCE(MONTH(k.tgl_keluar), MONTH(CURDATE())) as m,
            COUNT(kd.id) as total_docs,
            SUM(COALESCE(kd.cek_idt, 0)) as total_idt,
            SUM(COALESCE(kd.cek_tpas, 0)) as total_tpas,
            SUM(COALESCE(kd.cek_tdok, 0)) as total_tdok,
            SUM(COALESCE(kd.cek_tper, 0)) as total_tper,
            SUM(CASE WHEN kd.cek_terbaca=1 AND kd.cek_singkatan=1 AND kd.cek_koreksi=1 AND kd.cek_bagian_kosong=1 THEN 1 ELSE 0 END) as total_baik,
            SUM(CASE WHEN TIMESTAMPDIFF(HOUR, kd.created_at, COALESCE(kd.updated_at, kd.created_at)) <= 24 THEN 1 ELSE 0 END) as total_waktu
         FROM dokter d
         LEFT JOIN kelengkapan_dokumen kd ON kd.pengisi_tersangka LIKE CONCAT('%', d.name, '%')
         LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id AND YEAR(k.tgl_keluar) = :year
         GROUP BY COALESCE(MONTH(k.tgl_keluar), MONTH(CURDATE()))";
    
    $stmt1 = $db->prepare($sql1);
    $stmt1->execute([':year' => $year]);
    $globalMetrics = $stmt1->fetchAll(PDO::FETCH_ASSOC);

    // Query 2: Specific document metrics per month
    $specificDocs = [
        'doc_1' => ['RM 2.1'], // General consent
        'doc_2' => ['RM 12.1'], // Informed consent
        'doc_3' => ['RM 3.1'], // Triage IGD
        'doc_4' => ['RM 5.1'], // Asesmen awal keperawatan rawat inap
        'doc_5' => ['RM 5.6'], // Asesmen awal medis rawat inap
        'doc_6' => ['RM 6.1'], // Catatan perkembangan pasien terintegrasi
        'doc_7' => ['RM 9.15'], // Lembar observasi
        'doc_8' => ['RM 12.15'], // Pemberian informasi oleh DPJP
        'doc_9' => ['RM 16.1'], // Penilaian pra anestesi-sedasi
        'doc_10' => ['RM 16.2'], // Monitoring anestesi lokal
        'doc_11' => ['RM 16.3'], // Laporan anestesi
        'doc_12' => ['RM 16.8'], // Asesmen pra bedah
        'doc_13' => ['RM 16.9', 'RM 16.10'], // Penandaan lokasi operasi (wanita/pria)
        'doc_14' => ['RM 16.7'], // Ceklis keselamatan pasien operasi
        'doc_15' => ['RM 16.11'], // Laporan operasi
        'doc_16' => ['RM 11.2'] // Transfer pasien
    ];

    $allDocIds = [];
    foreach($specificDocs as $ids) {
        $allDocIds = array_merge($allDocIds, $ids);
    }
    $inPlaceholders = implode(',', array_fill(0, count($allDocIds), '?'));

    $sql2 = "SELECT 
                COALESCE(MONTH(k.tgl_keluar), MONTH(CURDATE())) as m,
                kd.dokumen_id,
                COUNT(kd.id) as total_doc,
                SUM(CASE WHEN kd.status_kelengkapan = 'Lengkap' THEN 1 ELSE 0 END) as total_lengkap
             FROM dokter d
             LEFT JOIN kelengkapan_dokumen kd ON kd.pengisi_tersangka LIKE CONCAT('%', d.name, '%')
             LEFT JOIN kunjungan_rm k ON kd.kunjungan_id = k.id AND YEAR(k.tgl_keluar) = ?
             WHERE kd.dokumen_id IN ($inPlaceholders)
             GROUP BY COALESCE(MONTH(k.tgl_keluar), MONTH(CURDATE())), kd.dokumen_id";
    
    $params2 = array_merge([$year], $allDocIds);
    $stmt2 = $db->prepare($sql2);
    $stmt2->execute($params2);
    $docMetricsRaw = $stmt2->fetchAll(PDO::FETCH_ASSOC);

    // Initialize data structure for 12 months
    $monthlyData = [];
    for($i=1; $i<=12; $i++) {
        $monthlyData[$i] = [
            'total_docs' => 0,
            'idt' => 0,
            'tpas' => 0,
            'tdok' => 0,
            'tper' => 0,
            'baik' => 0,
            'waktu' => 0,
            'docs' => array_fill(1, 16, ['total' => 0, 'lengkap' => 0])
        ];
    }

    foreach($globalMetrics as $row) {
        $m = (int)$row['m'];
        $monthlyData[$m]['total_docs'] = (int)$row['total_docs'];
        $monthlyData[$m]['idt'] = (int)$row['total_idt'];
        $monthlyData[$m]['tpas'] = (int)$row['total_tpas'];
        $monthlyData[$m]['tdok'] = (int)$row['total_tdok'];
        $monthlyData[$m]['tper'] = (int)$row['total_tper'];
        $monthlyData[$m]['baik'] = (int)$row['total_baik'];
        $monthlyData[$m]['waktu'] = (int)$row['total_waktu'];
    }

    foreach($docMetricsRaw as $row) {
        $m = (int)$row['m'];
        $docId = $row['dokumen_id'];
        
        // Find which doc group it belongs to
        foreach($specificDocs as $key => $ids) {
            if(in_array($docId, $ids)) {
                $idx = (int)str_replace('doc_', '', $key);
                $monthlyData[$m]['docs'][$idx]['total'] += (int)$row['total_doc'];
                $monthlyData[$m]['docs'][$idx]['lengkap'] += (int)$row['total_lengkap'];
                break;
            }
        }
    }

    // Format output to be exactly what frontend needs (Percentages)
    // We will return data for 12 months
    $percentages = [];
    for($m=1; $m<=12; $m++) {
        $d = $monthlyData[$m];
        $total = max(1, $d['total_docs']); // Prevent division by zero
        
        $p = [
            'm' => $m,
            'idt' => round(($d['idt'] / $total) * 100),
            'tpas' => round(($d['tpas'] / $total) * 100),
            'tdok' => round(($d['tdok'] / $total) * 100),
            'tper' => round(($d['tper'] / $total) * 100),
            'baik' => round(($d['baik'] / $total) * 100),
            'waktu' => round(($d['waktu'] / $total) * 100),
            'docs' => []
        ];

        for($i=1; $i<=16; $i++) {
            $dtot = max(1, $d['docs'][$i]['total']);
            $p['docs'][$i] = round(($d['docs'][$i]['lengkap'] / $dtot) * 100);
            
            // If there were no documents of this type in the month, we can output 0 or null.
            // Outputting 0 is fine for percentages.
            if ($d['docs'][$i]['total'] == 0) {
                $p['docs'][$i] = 0; // Or null if we want to show '-'
            }
        }
        $percentages[$m] = $p;
    }

    echo json_encode([
        'status' => 'success',
        'data' => $percentages
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'message' => $e->getMessage()
    ]);
}
?>
