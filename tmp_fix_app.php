<?php
// Restore app.js first
exec("git checkout js/app.js");

// Now we modify it carefully in PHP
$app_js = file_get_contents('js/app.js');

// 1. Add renderKomponenData to viewInitializers
$search1 = "'view-laporan-dmr': typeof initLaporanDMR === 'function' ? initLaporanDMR : null,";
$replace1 = $search1 . "\n        'view-laporan-informed': typeof renderKomponenData === 'function' ? renderKomponenData : null,";
$app_js = str_replace($search1, $replace1, $app_js);

// 2. Add renderKomponenData at the end of the file
$append = <<<EOT

// ===== LAPORAN KELENGKAPAN RESUME MEDIS =====
async function renderKomponenData() {
    const tbodyKomponen = document.getElementById('tbodyKomponen');
    if(!tbodyKomponen) return;

    const year = document.getElementById('filterTahunKelengkapan') ? document.getElementById('filterTahunKelengkapan').value : new Date().getFullYear();
    const period = document.getElementById('filterPeriodeKelengkapan') ? document.getElementById('filterPeriodeKelengkapan').value : 'tahunan';
    
    tbodyKomponen.innerHTML = `<tr><td colspan="\${period === 'tahunan' ? 14 : 5}" class="text-center py-4">Memuat data...</td></tr>`;
    
    try {
        const res = await fetchData(`laporan_klpcm.php?year=\${year}`);
        if (!res || !res.data) throw new Error("Format data tidak valid");
        
        const mData = res.data; // Object from 1 to 12
        
        let startMonth = 1;
        let endMonth = 12;
        let periodHeaderHtml = '';

        if (period === 'q1') { startMonth = 1; endMonth = 3; periodHeaderHtml = '<th colspan="2">KOMPONEN ANALISIS</th><th>JAN</th><th>FEB</th><th>MAR</th>'; }
        else if (period === 'q2') { startMonth = 4; endMonth = 6; periodHeaderHtml = '<th colspan="2">KOMPONEN ANALISIS</th><th>APR</th><th>MEI</th><th>JUN</th>'; }
        else if (period === 'q3') { startMonth = 7; endMonth = 9; periodHeaderHtml = '<th colspan="2">KOMPONEN ANALISIS</th><th>JUL</th><th>AGU</th><th>SEP</th>'; }
        else if (period === 'q4') { startMonth = 10; endMonth = 12; periodHeaderHtml = '<th colspan="2">KOMPONEN ANALISIS</th><th>OKT</th><th>NOV</th><th>DES</th>'; }
        else {
            periodHeaderHtml = '<th colspan="2">KOMPONEN ANALISIS</th><th>JAN</th><th>FEB</th><th>MAR</th><th>APR</th><th>MEI</th><th>JUN</th><th>JUL</th><th>AGU</th><th>SEP</th><th>OKT</th><th>NOV</th><th>DES</th>';
        }

        const theadPeriod = document.getElementById('theadPeriodKelengkapan');
        if (theadPeriod) theadPeriod.innerHTML = periodHeaderHtml;

        const getTds = (key) => {
            let html = '';
            for(let m=startMonth; m<=endMonth; m++) {
                const val = mData[m] ? mData[m][key] : 0;
                html += `<td class="col-value">\${val}%</td>`;
            }
            return html;
        };

        const getDocTds = (idx) => {
            let html = '';
            for(let m=startMonth; m<=endMonth; m++) {
                const val = mData[m] && mData[m].docs ? mData[m].docs[idx] : 0;
                html += `<td class="col-value">\${val}%</td>`;
            }
            return html;
        };

        const komponenData = [
            { type: 'group', name: 'IDENTITAS PASIEN' },
            { type: 'item', no: 1, name: 'No.Rekam Medis, Nama, Tanggal Lahir', typeKey: 'idt' },
            { type: 'group', name: 'AUTENTIFIKASI PENULISAN' },
            { type: 'item', no: 1, name: 'Nama & tanda tangan pasien/ keluarga', typeKey: 'tpas' },
            { type: 'item', no: 2, name: 'Nama & tanda tangan dokter', typeKey: 'tdok' },
            { type: 'item', no: 3, name: 'Nama & tanda tangan perawat', typeKey: 'tper' },
            { type: 'group', name: 'CATATAN YANG BAIK' },
            { type: 'item', no: 1, name: 'Terbaca, tidak ada coretan/ tipe-x dan tidak ada bagian kosong', typeKey: 'baik' },
            { type: 'item', no: 2, name: 'Tanggal dan waktu pengisian', typeKey: 'waktu' },
            { type: 'group', name: 'KELENGKAPAN CATATAN PENTING' },
            { type: 'item', no: 1, name: 'Persetujuan umum (General consent)', docIdx: 1 },
            { type: 'item', no: 2, name: 'Informed consent', docIdx: 2 },
            { type: 'item', no: 3, name: 'Triage IGD', docIdx: 3 },
            { type: 'item', no: 4, name: 'Asesmen awal keperawatan rawat inap', docIdx: 4 },
            { type: 'item', no: 5, name: 'Asesmen awal medis rawat inap', docIdx: 5 },
            { type: 'item', no: 6, name: 'Catatan perkembangan pasien terintegrasi', docIdx: 6 },
            { type: 'item', no: 7, name: 'Lembar observasi', docIdx: 7 },
            { type: 'item', no: 8, name: 'Pemberian informasi oleh DPJP', docIdx: 8 },
            { type: 'item', no: 9, name: 'Penilaian pra anestesi-sedasi', docIdx: 9 },
            { type: 'item', no: 10, name: 'Monitoring anestesi lokal dan sedasi ringan', docIdx: 10 },
            { type: 'item', no: 11, name: 'Laporan anestesi', docIdx: 11 },
            { type: 'item', no: 12, name: 'Asesmen pra bedah', docIdx: 12 },
            { type: 'item', no: 13, name: 'Penandaan lokasi operasi', docIdx: 13 },
            { type: 'item', no: 14, name: 'Ceklis keselamatan pasien operasi', docIdx: 14 },
            { type: 'item', no: 15, name: 'Laporan operasi', docIdx: 15 },
            { type: 'item', no: 16, name: 'Transfer pasien', docIdx: 16 }
        ];

        let html2 = '';
        const colSpanGroup = period === 'tahunan' ? 14 : 5;
        
        komponenData.forEach(row => {
            if (row.type === 'group') {
                html2 += `<tr class="group-header"><td colspan="\${colSpanGroup}">\${row.name}</td></tr>`;
            } else {
                html2 += `<tr>`;
                if(row.no) html2 += `<td class="col-number">\${row.no}</td><td>\${row.name}</td>`;
                else html2 += `<td></td><td>\${row.name}</td>`;
                
                if (row.typeKey) {
                    html2 += getTds(row.typeKey);
                } else if (row.docIdx) {
                    html2 += getDocTds(row.docIdx);
                }
                html2 += `</tr>`;
            }
        });
        tbodyKomponen.innerHTML = html2;

    } catch (e) {
        console.error(e);
        tbodyKomponen.innerHTML = `<tr><td colspan="\${period === 'tahunan' ? 14 : 5}" class="text-center text-red-500">Gagal memuat data laporan</td></tr>`;
    }
}
EOT;

$app_js .= $append;
file_put_contents('js/app.js', $app_js);

// Next: Update laporan-kelengkapan.html to add dropdown for "Period"
$html = file_get_contents('laporan-kelengkapan.html');
// remove the `<script>` tag at the bottom because we moved it
$html = preg_replace('/<script>.*?<\/script>/s', '', $html);

// Add the period dropdown
$search2 = '<select id="filterTahunKelengkapan"';
$replace2 = '<select id="filterPeriodeKelengkapan" class="form-select" style="border-radius: 8px; padding: 0.5rem 1rem;" onchange="renderKomponenData()">
            <option value="tahunan" selected>Tahunan</option>
            <option value="q1">Kuartal 1 (Jan-Mar)</option>
            <option value="q2">Kuartal 2 (Apr-Jun)</option>
            <option value="q3">Kuartal 3 (Jul-Sep)</option>
            <option value="q4">Kuartal 4 (Okt-Des)</option>
        </select>
        <select id="filterTahunKelengkapan"';
$html = str_replace($search2, $replace2, $html);

// Add ID to the thead row so we can dynamically rewrite it
$search3 = '<tr>
                        <th colspan="2">KOMPONEN ANALISIS</th>';
$replace3 = '<tr id="theadPeriodKelengkapan">
                        <th colspan="2">KOMPONEN ANALISIS</th>';
$html = str_replace($search3, $replace3, $html);

file_put_contents('laporan-kelengkapan.html', $html);
echo "DONE";
?>