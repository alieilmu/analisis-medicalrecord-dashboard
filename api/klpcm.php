<?php
header('Content-Type: application/json');
require_once 'config/database.php';

try {
    $db = getConnection();

    $month = isset($_GET['month']) ? (int)$_GET['month'] : (int)date('m');
    $year = isset($_GET['year']) ? (int)$_GET['year'] : (int)date('Y');

    // Fetch the completeness rows for the selected period once (indexed via kunjungan_id),
    // then aggregate per unit/doctor/KSM in PHP. The previous version ran a separate
    // LEFT JOIN with `pengisi_tersangka LIKE '%name%'` for every unit and every doctor,
    // scanning the whole kelengkapan_dokumen table each time (and could false-match when
    // one name was a substring of another). This single query + in-memory tally avoids both.
    $sqlRows = "SELECT kd.pengisi_tersangka, kd.status_kelengkapan
                FROM kelengkapan_dokumen kd
                JOIN kunjungan_rm k ON kd.kunjungan_id = k.id
                WHERE MONTH(k.tgl_keluar) = :month AND YEAR(k.tgl_keluar) = :year";
    $stmtRows = $db->prepare($sqlRows);
    $stmtRows->execute([':month' => $month, ':year' => $year]);
    $rows = $stmtRows->fetchAll(PDO::FETCH_ASSOC);

    // Master lists (small tables) used to resolve each name in `pengisi_tersangka`
    // to a canonical unit or doctor, case/whitespace-insensitively.
    $units = $db->query("SELECT name FROM unit")->fetchAll(PDO::FETCH_COLUMN);
    $doctors = $db->query("SELECT name, spesialis FROM dokter")->fetchAll(PDO::FETCH_ASSOC);

    $unitByKey = [];
    foreach ($units as $u) {
        $unitByKey[strtoupper(trim($u))] = $u;
    }

    $doctorNameByKey = [];
    $spesialisByDoctor = [];
    foreach ($doctors as $d) {
        $doctorNameByKey[strtoupper(trim($d['name']))] = $d['name'];
        $spesialisByDoctor[$d['name']] = $d['spesialis'];
    }

    $unitTally = [];   // name => ['total' => n, 'incomplete' => n]
    $dokterTally = []; // name => ['total' => n, 'incomplete' => n, 'ksm' => spesialis]
    $ksmTally = [];    // spesialis => ['total' => n, 'incomplete' => n]

    $totalDocs = 0;
    $totalIncomplete = 0;

    foreach ($rows as $row) {
        $totalDocs++;
        $isIncomplete = ($row['status_kelengkapan'] !== 'Lengkap') ? 1 : 0;
        $totalIncomplete += $isIncomplete;

        if (empty($row['pengisi_tersangka'])) continue;

        // pengisi_tersangka is stored as a comma-joined list of exact unit/doctor names
        foreach (explode(',', $row['pengisi_tersangka']) as $rawName) {
            $name = trim($rawName);
            if ($name === '') continue;
            $key = strtoupper($name);

            if (isset($unitByKey[$key])) {
                $canonical = $unitByKey[$key];
                if (!isset($unitTally[$canonical])) $unitTally[$canonical] = ['total' => 0, 'incomplete' => 0];
                $unitTally[$canonical]['total']++;
                $unitTally[$canonical]['incomplete'] += $isIncomplete;
            } elseif (isset($doctorNameByKey[$key])) {
                $canonical = $doctorNameByKey[$key];
                $ksm = $spesialisByDoctor[$canonical];

                if (!isset($dokterTally[$canonical])) $dokterTally[$canonical] = ['total' => 0, 'incomplete' => 0, 'ksm' => $ksm];
                $dokterTally[$canonical]['total']++;
                $dokterTally[$canonical]['incomplete'] += $isIncomplete;

                if (!isset($ksmTally[$ksm])) $ksmTally[$ksm] = ['total' => 0, 'incomplete' => 0];
                $ksmTally[$ksm]['total']++;
                $ksmTally[$ksm]['incomplete'] += $isIncomplete;
            }
            // Unrecognized name (doesn't match any current unit/doctor): skip,
            // same as the old query which only counted rows joined via HAVING total > 0.
        }
    }

    $byIncompleteDesc = function ($a, $b) { return $b['incomplete'] - $a['incomplete']; };

    $unitData = [];
    foreach ($unitTally as $name => $t) {
        $unitData[] = ['name' => $name, 'total' => $t['total'], 'incomplete' => $t['incomplete']];
    }
    usort($unitData, $byIncompleteDesc);

    $dokterData = [];
    foreach ($dokterTally as $name => $t) {
        $dokterData[] = ['name' => $name, 'ksm' => $t['ksm'], 'total' => $t['total'], 'incomplete' => $t['incomplete']];
    }
    usort($dokterData, $byIncompleteDesc);

    $ksmData = [];
    foreach ($ksmTally as $name => $t) {
        $ksmData[] = ['name' => $name, 'total' => $t['total'], 'incomplete' => $t['incomplete']];
    }
    usort($ksmData, $byIncompleteDesc);

    echo json_encode([
        'status' => 'success',
        'data' => [
            'summary' => [
                'total_docs' => $totalDocs,
                'total_incomplete' => $totalIncomplete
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
