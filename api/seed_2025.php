<?php
// seed_2025.php
require_once 'config/database.php';
$db = getConnection();

// Increase max execution time for safety
set_time_limit(0);
ini_set('memory_limit', '1024M');

$month = isset($_GET['month']) ? (int)$_GET['month'] : null;

if (!$month || $month < 1 || $month > 12) {
    echo '<!DOCTYPE html>
    <html>
    <head>
        <title>Seeder 2025</title>
        <style>
            body { font-family: monospace; background: #000; color: #0f0; margin: 2rem; }
            button { padding: 10px 20px; background: #4a90e2; color: #fff; border: none; font-size: 16px; cursor: pointer; }
        </style>
    </head>
    <body>
        <h1>Generator Data Kunjungan & Analisis Tahun 2025</h1>
        <p>Proses ini akan menghasilkan 400 - 900 kunjungan per bulan (Total ~8.000 kunjungan) beserta detail analisis rekam medisnya.</p>
        <button id="btnStart" onclick="startSeed()">Mulai Generate Data</button>
        <div id="log" style="margin-top:20px; padding:10px; border:1px solid #0f0; min-height:300px;">Menunggu untuk dimulai...</div>
        
        <script>
            async function startSeed() {
                const btn = document.getElementById("btnStart");
                btn.disabled = true;
                btn.innerText = "Memproses...";
                const log = document.getElementById("log");
                log.innerHTML = "";
                
                for(let m=1; m<=12; m++) {
                    log.innerHTML += `<div>[Bulan ${m}] Memulai proses generasi data...</div>`;
                    window.scrollTo(0, document.body.scrollHeight);
                    try {
                        let res = await fetch("seed_2025.php?month=" + m);
                        let text = await res.text();
                        log.innerHTML += `<div>[Bulan ${m}] Selesai: ${text}</div><br>`;
                    } catch (e) {
                        log.innerHTML += `<div style="color:red">[Bulan ${m}] GAGAL! ${e}</div><br>`;
                        break;
                    }
                }
                log.innerHTML += `<div><b>PROSES SELESAI SELURUHNYA!</b></div>`;
                btn.innerText = "Selesai";
            }
        </script>
    </body>
    </html>';
    exit;
}

$year = 2025;

// The user strictly requested these to be analyzed in the charts
$requestedDocs = ['RM 4.15', 'RM 1.6', 'RM 14.34', 'RM 14.43', 'RM 21.18', 'RM 16.11', 'RM 16.16'];

// Get existing 'Wajib' or 'Umum' docs
$stmtWajib = $db->query("SELECT id FROM dokumen WHERE LOWER(category) IN ('wajib', 'umum')");
$wajibDocs = $stmtWajib->fetchAll(PDO::FETCH_COLUMN);

// Force inclusion of requested docs in Wajib
$wajibDocs = array_unique(array_merge($requestedDocs, $wajibDocs));

// Trim or pad to exactly 14 mandatory docs
if (count($wajibDocs) > 14) {
    // Keep the requested docs, randomly select the rest to make 14
    $others = array_diff($wajibDocs, $requestedDocs);
    shuffle($others);
    $wajibDocs = array_merge($requestedDocs, array_slice($others, 0, 14 - count($requestedDocs)));
} else if (count($wajibDocs) < 14) {
    // Get random docs to pad to 14
    $needed = 14 - count($wajibDocs);
    $in = "'" . implode("','", $wajibDocs) . "'";
    $stmtPad = $db->query("SELECT id FROM dokumen WHERE id NOT IN ($in) LIMIT $needed");
    $wajibDocs = array_merge($wajibDocs, $stmtPad->fetchAll(PDO::FETCH_COLUMN));
}

// Fetch all other documents
$inWajib = "'" . implode("','", $wajibDocs) . "'";
$stmtOther = $db->query("SELECT id FROM dokumen WHERE id NOT IN ($inWajib)");
$otherDocs = $stmtOther->fetchAll(PDO::FETCH_COLUMN);

// Get last No RM
$stmtLastRM = $db->query("SELECT id FROM pasien ORDER BY id DESC LIMIT 1");
$lastRM = $stmtLastRM->fetchColumn();

$prefix = "RM-";
$num = 10000;
if ($lastRM && preg_match('/^([a-zA-Z-]+)(\d+)$/', $lastRM, $matches)) {
    $prefix = $matches[1];
    $num = (int)$matches[2];
}

$stmtPasien = $db->query("SELECT id FROM pasien LIMIT 100"); // Keep pool small for reuse
$pasiens = $stmtPasien->fetchAll(PDO::FETCH_COLUMN);

$stmtRooms = $db->query("SELECT id FROM ruangan");
$rooms = $stmtRooms->fetchAll(PDO::FETCH_COLUMN);
if (empty($rooms)) {
    die("Error: No rooms found. Seed master data first.");
}

$numVisits = rand(400, 900);
$db->beginTransaction();

try {
    for ($i = 0; $i < $numVisits; $i++) {
        // Patient selection (30% chance existing, 70% chance new)
        if (!empty($pasiens) && rand(1, 100) > 70) {
            $pasienId = $pasiens[array_rand($pasiens)];
        } else {
            $num++;
            $pasienId = $prefix . str_pad($num, 6, "0", STR_PAD_LEFT);
            $pName = "Pasien Demo " . $num;
            $tglLahir = date('Y-m-d', strtotime('-' . rand(5, 80) . ' years'));
            $jk = rand(0, 1) ? 'Laki-laki' : 'Perempuan';
            
            $insPasien = $db->prepare("INSERT INTO pasien (id, name, tgl_lahir, jk) VALUES (?, ?, ?, ?)");
            $insPasien->execute([$pasienId, $pName, $tglLahir, $jk]);
            $pasiens[] = $pasienId; 
        }

        // Visit details
        $kunjunganId = "K-" . date("Ymd", strtotime("$year-$month-01")) . "-" . rand(1000, 99999) . "-$i";
        
        $dayInMonth = rand(1, 28);
        $tglMasuk = "$year-" . str_pad($month, 2, "0", STR_PAD_LEFT) . "-" . str_pad($dayInMonth, 2, "0", STR_PAD_LEFT);
        
        $tglKeluar = date('Y-m-d', strtotime($tglMasuk . ' + ' . rand(1, 7) . ' days'));
        // Simulate tgl_terima_rm between 0 to 45 days after keluar (creates some DMR cases)
        $tglTerima = date('Y-m-d H:i:s', strtotime($tglKeluar . ' + ' . rand(0, 45) . ' days'));
        
        $ruanganId = $rooms[array_rand($rooms)];

        $insKunj = $db->prepare("INSERT INTO kunjungan_rm (id, pasien_id, tgl_masuk, tgl_keluar, tgl_terima_rm, ruangan_id, status_kunjungan) VALUES (?, ?, ?, ?, ?, ?, 'Lengkap')");
        $insKunj->execute([$kunjunganId, $pasienId, $tglMasuk, $tglKeluar, $tglTerima, $ruanganId]);

        // Documents for this visit
        $numDocs = rand(25, 100);
        $visitDocs = $wajibDocs; 

        $needed = $numDocs - count($visitDocs);
        if ($needed > 0 && !empty($otherDocs)) {
            shuffle($otherDocs);
            $selectedOther = array_slice($otherDocs, 0, min($needed, count($otherDocs)));
            $visitDocs = array_merge($visitDocs, $selectedOther);
        }

        // Insert kelengkapan_dokumen (using chunking to avoid query length limits)
        $insertValues = [];
        $insertParams = [];
        
        foreach ($visitDocs as $docId) {
            $isIncomplete = rand(1, 100) > 85; // 15% chance to be incomplete
            $status = $isIncomplete ? 'Belum Lengkap' : 'Lengkap';
            
            $c_idt = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_waktu = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_nama = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_tdok = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_tper = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_tpas = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_terbaca = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_singkatan = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_koreksi = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;
            $c_kosong = $isIncomplete ? (rand(1, 100) > 30 ? 1 : 0) : 1;

            // Optional: for the charts, we might want higher error rates on the requested docs to show nice bar variations
            if (in_array($docId, $requestedDocs)) {
                if (rand(1, 100) > 70) {
                    $status = 'Belum Lengkap';
                    $c_idt = (rand(1, 100) > 50 ? 1 : 0);
                    $c_waktu = (rand(1, 100) > 50 ? 1 : 0);
                    $c_kosong = (rand(1, 100) > 50 ? 1 : 0);
                }
            }

            $insertValues[] = "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            array_push($insertParams, $kunjunganId, $docId, $status, $c_idt, $c_waktu, $c_nama, $c_tdok, $c_tper, $c_tpas, $c_terbaca, $c_singkatan, $c_koreksi, $c_kosong, $tglTerima);
        }

        if (!empty($insertValues)) {
            $insertQuery = "INSERT INTO kelengkapan_dokumen (kunjungan_id, dokumen_id, status_kelengkapan, cek_idt, cek_waktu, cek_nama, cek_tdok, cek_tper, cek_tpas, cek_terbaca, cek_singkatan, cek_koreksi, cek_bagian_kosong, created_at) VALUES ";
            $stmtDetail = $db->prepare($insertQuery . implode(',', $insertValues));
            $stmtDetail->execute($insertParams);
        }
    }

    $db->commit();
    echo "Berhasil menghasilkan $numVisits data kunjungan.";
} catch (Exception $e) {
    $db->rollBack();
    echo "Error: " . $e->getMessage();
}
?>
