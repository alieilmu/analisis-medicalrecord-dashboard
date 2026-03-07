/**
 * masterData.js
 * Logic for managing Master Data: Unit, Ruangan, Dokumen, Pasien, and Dokter
 * Integrated with PHP backend API
 */

const API_BASE_URL = 'api';

// --- Utility Functions ---

function showToast(message, type = 'success') {
    // A simple mock toast implementation. In a real app, you'd create a DOM element to show this.
    console.log(`[${type.toUpperCase()}] ${message}`);
    const prefix = type === 'error' ? 'Gagal' : 'Sukses';
    alert(`${prefix}: ${message}`);
}

async function fetchData(endpoint) {
    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Fetch error:', error);
        return [];
    }
}

async function postData(endpoint, data) {
    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Post error:', error);
        throw error;
    }
}

async function deleteDataAPI(endpoint, id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: id })
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Delete error:', error);
        throw error;
    }
}

function setupFormSubmission() {
    const forms = document.querySelectorAll('.master-form');
    forms.forEach(form => {
        // Clone the form to remove any previously attached event listeners
        const newForm = form.cloneNode(true);
        if (form.parentNode) {
            form.parentNode.replaceChild(newForm, form);
        }

        newForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const tipeData = newForm.dataset.tipe;
            if (tipeData) {
                const formData = new FormData(newForm);
                const dataObj = Object.fromEntries(formData.entries());

                try {
                    console.log(`[DEBUG] setupFormSubmission - Payload for ${tipeData}.php:`, dataObj);
                    await postData(`${tipeData}.php`, dataObj);
                    showToast('Data berhasil disimpan!', 'success');
                    newForm.reset();

                    // Re-render corresponding table based on data type
                    const initFunctions = {
                        'unit': typeof initMasterUnit === 'function' ? initMasterUnit : null,
                        'ruangan': typeof initMasterRuangan === 'function' ? initMasterRuangan : null,
                        'dokumen': typeof initMasterDokumen === 'function' ? initMasterDokumen : null,
                        'pasien': typeof initMasterPasien === 'function' ? initMasterPasien : null,
                        'dokter': typeof initMasterDokter === 'function' ? initMasterDokter : null
                    };
                    if (initFunctions[tipeData]) initFunctions[tipeData]();
                } catch (error) {
                    showToast('Gagal menyimpan data. Pastikan ID unik dan data valid.', 'error');
                }
            } else {
                showToast('Gagal menyimpan. Tipe data tidak valid.', 'error');
            }
        });
    });
}

function createActionButton(iconClass, btnClass = '', onclickAttr = '') {
    return `<button type="button" class="btn-icon-only ${btnClass}" onclick="${onclickAttr}"><i class="${iconClass}"></i></button>`;
}

async function handleDelete(type, id) {
    if (confirm(`Apakah Anda yakin ingin menghapus data dengan ID ${id}?`)) {
        try {
            await deleteDataAPI(`${type}.php`, id);
            showToast('Data berhasil dihapus!', 'success');

            const initFunctions = {
                'unit': typeof initMasterUnit === 'function' ? initMasterUnit : null,
                'ruangan': typeof initMasterRuangan === 'function' ? initMasterRuangan : null,
                'dokumen': typeof initMasterDokumen === 'function' ? initMasterDokumen : null,
                'pasien': typeof initMasterPasien === 'function' ? initMasterPasien : null,
                'dokter': typeof initMasterDokter === 'function' ? initMasterDokter : null
            };
            if (initFunctions[type]) initFunctions[type]();
        } catch (error) {
            showToast('Gagal menghapus data. Mungkin ada data lain yang masih terhubung.', 'error');
        }
    }
}

function setupInputFormatting() {
    // Note: The XX-XX-XX-XX ID formatting requirement was removed as per user request.
    // Leaving this function empty to satisfy existing calls without breaking the app.
}

function setupPasienAutoTitle() {
    const tglLahirInput = document.getElementById('pasienTglLahir');
    const jkInput = document.getElementById('pasienJk');
    const statusPernikahanInput = document.getElementById('pasienStatusPernikahan');
    const titleInput = document.getElementById('pasienTitle');

    if (!tglLahirInput || !jkInput || !statusPernikahanInput || !titleInput) return;

    function calculateTitle() {
        const tglLahirVal = tglLahirInput.value;
        const jkVal = jkInput.value;
        const statusVal = statusPernikahanInput.value;

        if (!tglLahirVal || !jkVal || !statusVal) {
            titleInput.value = '';
            return;
        }

        const birthDate = new Date(tglLahirVal);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        let title = '';
        if (age < 12) {
            title = 'An';
        } else {
            if (jkVal === 'Laki-laki') {
                title = 'Tn';
            } else if (jkVal === 'Perempuan') {
                if (statusVal === 'Belum Menikah') {
                    title = 'Nn';
                } else if (statusVal === 'Sudah Menikah' || statusVal === 'Janda/Duda') {
                    title = 'Ny';
                }
            }
        }
        titleInput.value = title;
    }

    tglLahirInput.addEventListener('change', calculateTitle);
    jkInput.addEventListener('change', calculateTitle);
    statusPernikahanInput.addEventListener('change', calculateTitle);
}

// --- Specific Page Initializers ---

async function initMasterUnit() {
    setupFormSubmission();

    // 2. Bind Excel Import Event Listener
    const btnImportUnitClick = document.getElementById('btnImportUnitClick');
    const inputImportUnitExcel = document.getElementById('importUnitExcel');

    if (btnImportUnitClick && inputImportUnitExcel) {
        btnImportUnitClick.onclick = () => inputImportUnitExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportUnitExcel.cloneNode(true);
        inputImportUnitExcel.parentNode.replaceChild(newFileInput, inputImportUnitExcel);
        
        newFileInput.addEventListener('change', handleImportUnitExcel);
    }

    // 3. Render Table
    const tbody = document.getElementById('tableBodyUnit');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('unit.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    // Bind Excel Import Event Listener for Dokter
    const btnImportDokterClick = document.getElementById('btnImportDokterClick');
    const inputImportDokterExcel = document.getElementById('importDokterExcel');

    if (btnImportDokterClick && inputImportDokterExcel) {
        btnImportDokterClick.onclick = () => inputImportDokterExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportDokterExcel.cloneNode(true);
        inputImportDokterExcel.parentNode.replaceChild(newFileInput, inputImportDokterExcel);
        
        newFileInput.addEventListener('change', handleImportDokterExcel);
    }

    const rowsHtml = data.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td class="font-medium">${item.id}</td>
            <td class="font-semibold text-dark">${item.name}</td>
            <td>${item.deskripsi || '-'}</td>
            <td>
                <div class="action-buttons">
                    ${createActionButton('ph ph-pencil-simple')}
                    ${createActionButton('ph ph-trash', 'danger', `handleDelete('unit', '${item.id}')`)}
                </div>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = rowsHtml;
}

async function initMasterRuangan() {
    setupFormSubmission();

    // Bind Excel Import Event Listener for Ruangan
    const btnImportRuanganClick = document.getElementById('btnImportRuanganClick');
    const inputImportRuanganExcel = document.getElementById('importRuanganExcel');

    if (btnImportRuanganClick && inputImportRuanganExcel) {
        btnImportRuanganClick.onclick = () => inputImportRuanganExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportRuanganExcel.cloneNode(true);
        inputImportRuanganExcel.parentNode.replaceChild(newFileInput, inputImportRuanganExcel);
        
        newFileInput.addEventListener('change', handleImportRuanganExcel);
    }

    const tbody = document.getElementById('tableBodyRuangan');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('ruangan.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    const rowsHtml = data.map((item, index) => {
        let badgeClass = 'badge';
        if (item.kelas.includes('VIP') || item.kelas.includes('Intensif')) badgeClass += ' badge-warning';
        else if (item.kelas.includes('Kelas 1')) badgeClass += ' badge-success';
        else badgeClass += ' tag';

        return `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium">${item.id}</td>
                <td class="font-semibold text-dark">${item.name}</td>
                <td>${item.kapasitas} Orang</td>
                <td><span class="${badgeClass}">${item.kelas}</span></td>
                <td>
                    <div class="action-buttons">
                        ${createActionButton('ph ph-pencil-simple')}
                        ${createActionButton('ph ph-trash', 'danger', `handleDelete('ruangan', '${item.id}')`)}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rowsHtml;
}

async function initMasterDokumen() {
    setupFormSubmission();

    // 1. Populate the Select Dropdown for Unit
    const selectUnit = document.getElementById('dokumenUnitId');
    if (selectUnit) {
        selectUnit.innerHTML = '<option value="" disabled selected>Memuat unit...</option>';
        try {
            const unitData = await fetchData('unit.php');

            // Clear and set default option
            selectUnit.innerHTML = '';
            const defaultOption = document.createElement('option');
            defaultOption.value = "";
            defaultOption.disabled = true;
            defaultOption.selected = true;
            defaultOption.textContent = "Pilih unit/unit tujuan...";
            selectUnit.appendChild(defaultOption);

            if (Array.isArray(unitData) && unitData.length > 0) {
                unitData.forEach(div => {
                    const option = document.createElement('option');
                    option.value = div.id;
                    option.textContent = `${div.id} - ${div.name}`;
                    selectUnit.appendChild(option);
                });
            }
        } catch (err) {
            console.error("Error fetching unit for dokumen:", err);
            selectUnit.innerHTML = '<option value="" disabled selected>Gagal memuat unit</option>';
        }
    }

    // 2. Bind Excel Import Event Listener
    const btnImportClick = document.getElementById('btnImportDokumenClick');
    const inputImportExcel = document.getElementById('importDokumenExcel');

    if (btnImportClick && inputImportExcel) {
        btnImportClick.onclick = () => inputImportExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportExcel.cloneNode(true);
        inputImportExcel.parentNode.replaceChild(newFileInput, inputImportExcel);
        
        newFileInput.addEventListener('change', handleImportDokumenExcel);
    }

    // 3. Render Table
    const tbody = document.getElementById('tableBodyDokumen');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('dokumen.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    const rowsHtml = data.map((item, index) => {
        return `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium">${item.id}</td>
                <td class="font-semibold text-dark">${item.name}</td>
                <td><span class="tag tag-blue">${item.unit_id}</span> ${item.unit_name || '-'}</td>
                <td>
                    <div class="action-buttons">
                        ${createActionButton('ph ph-pencil-simple')}
                        ${createActionButton('ph ph-trash', 'danger', `handleDelete('dokumen', '${item.id}')`)}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rowsHtml;
}

async function initMasterPasien() {
    setupInputFormatting();
    setupFormSubmission();
    setupPasienAutoTitle();

    const tbody = document.getElementById('tableBodyPasien');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('pasien.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    // Bind Excel Import Event Listener for Pasien
    const btnImportPasienClick = document.getElementById('btnImportPasienClick');
    const inputImportPasienExcel = document.getElementById('importPasienExcel');

    if (btnImportPasienClick && inputImportPasienExcel) {
        btnImportPasienClick.onclick = () => inputImportPasienExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportPasienExcel.cloneNode(true);
        inputImportPasienExcel.parentNode.replaceChild(newFileInput, inputImportPasienExcel);
        
        newFileInput.addEventListener('change', handleImportPasienExcel);
    }

    const rowsHtml = data.map((item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td class="font-medium format-rm-display">${item.id}</td>
            <td class="font-semibold text-dark">${item.title ? item.title + '. ' : ''}${item.name}</td>
            <td>${item.jk}</td>
            <td>${item.tgl_lahir}</td>
            <td>
                <div class="action-buttons">
                    ${createActionButton('ph ph-pencil-simple')}
                    ${createActionButton('ph ph-trash', 'danger', `handleDelete('pasien', '${item.id}')`)}
                </div>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = rowsHtml;
}

async function initMasterDokter() {
    setupFormSubmission();

    // Populate the Datalist for Unit
    const listUnit = document.getElementById('unitList');
    const inputUnitName = document.getElementById('dokterUnitName');

    if (listUnit && inputUnitName) {
        listUnit.innerHTML = '';
        try {
            const unitData = await fetchData('unit.php');
            if (Array.isArray(unitData) && unitData.length > 0) {
                window.unitDictionary = {};
                unitData.forEach(div => {
                    const option = document.createElement('option');
                    option.value = div.name;
                    listUnit.appendChild(option);
                    window.unitDictionary[div.name] = div.id;
                });
            }

            // Sync Name with ID field
            const hiddenUnitId = document.getElementById('dokterUnit');
            inputUnitName.addEventListener('input', (e) => {
                const searchName = e.target.value;
                if (window.unitDictionary && window.unitDictionary[searchName]) {
                    if (hiddenUnitId) hiddenUnitId.value = window.unitDictionary[searchName];
                    inputUnitName.setCustomValidity(''); // Valid
                } else {
                    if (hiddenUnitId) hiddenUnitId.value = '';
                    inputUnitName.setCustomValidity('Pilih Unit dari daftar yang tersedia.');
                }
            });
        } catch (err) {
            console.error("Error fetching unit:", err);
        }
    }

    const tbody = document.getElementById('tableBodyDokter');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('dokter.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    // Bind Excel Import Event Listener for Dokter
    const btnImportDokterClick = document.getElementById('btnImportDokterClick');
    const inputImportDokterExcel = document.getElementById('importDokterExcel');

    if (btnImportDokterClick && inputImportDokterExcel) {
        btnImportDokterClick.onclick = () => inputImportDokterExcel.click();
        
        // Remove previous event listener safely by replacing node
        const newFileInput = inputImportDokterExcel.cloneNode(true);
        inputImportDokterExcel.parentNode.replaceChild(newFileInput, inputImportDokterExcel);
        
        newFileInput.addEventListener('change', handleImportDokterExcel);
    }

    const rowsHtml = data.map((item, index) => {
        return `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium format-rm-display">${item.id}</td>
                <td class="font-semibold text-dark">${item.title ? item.title + '. ' : ''}${item.name}</td>
                <td>${item.spesialis}</td>
                <td>${item.unit_name || '-'}</td>
                <td>
                    <div class="action-buttons">
                        ${createActionButton('ph ph-pencil-simple')}
                        ${createActionButton('ph ph-trash', 'danger', `handleDelete('dokter', '${item.id}')`)}
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = rowsHtml;
}

// --- Excel Import/Export Functions for Dokumen ---
function downloadTemplateDokumen() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['Kode Dokumen', 'Nama Dokumen', 'ID Unit Terkait'],
        ['DOK-001', 'Resume Medis', 'DIV-01'],
        ['DOK-002', 'Laporan Operasi', 'DIV-02']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Auto-adjust column widths
    const colWidths = [{ wch: 20 }, { wch: 30 }, { wch: 25 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Dokumen");
    XLSX.writeFile(wb, "Template_Dokumen.xlsx");
}

async function exportDokumenToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('dokumen.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data dokumen untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'Kode Dokumen': item.id,
            'Nama Dokumen': item.name,
            'ID Unit Terkait': item.unit_id,
            'Nama Unit': item.unit_name || '-'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 20 }, { wch: 30 }, { wch: 25 }, { wch: 30 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Dokumen");

        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Dokumen_${timestamp}.xlsx`);
    } catch (error) {
        showToast('Gagal mengekspor data.', 'error');
    }
}

async function handleImportDokumenExcel(e) {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    
    const file = e.target.files[0];
    if (!file) return;

    // Optional visual tip for users
    console.log(`Membaca file excel: ${file.name}`);

    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // Convert to json, reading array of arrays structure
            const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            let successCount = 0;
            let failureCount = 0;

            // Start from index 1 to skip header row
            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[0]) continue; // Skip empty rows

                const payload = {
                    id: String(row[0] || '').trim(),
                    name: String(row[1] || '').trim(),
                    unit_id: String(row[2] || '').trim()
                };

                if (!payload.id || !payload.name || !payload.unit_id) {
                    failureCount++;
                    continue;
                }

                try {
                    await postData('dokumen.php', payload);
                    successCount++;
                } catch (err) {
                    console.error("Gagal saat import baris ke-", i, row, err);
                    failureCount++;
                }
            }

            showToast(`Import Selesai: ${successCount} berhasil, ${failureCount} gagal`, successCount > 0 ? 'success' : 'error');
            
            // Reload the table data
            if (typeof initMasterDokumen === 'function') {
                initMasterDokumen();
            }

        } catch (error) {
            console.error(error);
            showToast('Gagal memproses/membaca file Excel.', 'error');
        } finally {
            // Reset input so the same file could be selected again if needed
            document.getElementById('importDokumenExcel').value = '';
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// --- Excel Import/Export Functions for Unit ---
function downloadTemplateUnit() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['Kode Unit', 'Nama Unit', 'Deskripsi'],
        ['UNT-001', 'Unit Gawat Darurat', 'Penanganan pasien darurat 24 jam'],
        ['UNT-002', 'Rawat Jalan', 'Pelayanan poliklinik']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Auto-adjust column widths
    const colWidths = [{ wch: 20 }, { wch: 30 }, { wch: 50 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Unit");
    XLSX.writeFile(wb, "Template_Unit.xlsx");
}

async function exportUnitToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('unit.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data unit untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'Kode Unit': item.id,
            'Nama Unit': item.name,
            'Deskripsi': item.deskripsi || '-'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 20 }, { wch: 30 }, { wch: 50 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Unit");
        
        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Unit_${timestamp}.xlsx`);
    } catch (error) {
        showToast('Gagal mengekspor data.', 'error');
    }
}

async function handleImportUnitExcel(e) {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    
    const file = e.target.files[0];
    if (!file) return;

    console.log(`Membaca file excel: ${file.name}`);

    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            let successCount = 0;
            let failureCount = 0;

            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[0]) continue;

                const payload = {
                    id: String(row[0] || '').trim(),
                    name: String(row[1] || '').trim(),
                    deskripsi: String(row[2] || '').trim()
                };

                if (!payload.id || !payload.name) {
                    failureCount++;
                    continue;
                }

                try {
                    await postData('unit.php', payload);
                    successCount++;
                } catch (err) {
                    console.error("Gagal saat import baris ke-", i, row, err);
                    failureCount++;
                }
            }

            showToast(`Import Selesai: ${successCount} berhasil, ${failureCount} gagal`, successCount > 0 ? 'success' : 'error');
            
            if (typeof initMasterUnit === 'function') {
                initMasterUnit();
            }

        } catch (error) {
            console.error(error);
            showToast('Gagal memproses/membaca file Excel.', 'error');
        } finally {
            document.getElementById('importUnitExcel').value = '';
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// --- Excel Import/Export Functions for Ruangan ---
function downloadTemplateRuangan() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['Kode Ruangan', 'Nama Ruangan', 'Kelas', 'Kapasitas'],
        ['RU-001', 'Mawar 1', 'Kelas 1', 2],
        ['RU-002', 'Tulip Suite', 'Suite', 1],
        ['RU-003', 'IGD Transit', 'Transit', 4],
        ['RU-004', 'NICU Bayi', 'Perinatologi', 2]
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Auto-adjust column widths
    const colWidths = [{ wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 10 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Ruangan");
    XLSX.writeFile(wb, "Template_Ruangan.xlsx");
}

async function exportRuanganToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('ruangan.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data ruangan untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'Kode Ruangan': item.id,
            'Nama Ruangan': item.name,
            'Kelas': item.kelas,
            'Kapasitas': parseInt(item.kapasitas, 10)
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 20 }, { wch: 30 }, { wch: 20 }, { wch: 15 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Ruangan");
        
        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Ruangan_${timestamp}.xlsx`);
    } catch (error) {
        showToast('Gagal mengekspor data.', 'error');
    }
}

async function handleImportRuanganExcel(e) {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    
    const file = e.target.files[0];
    if (!file) return;

    console.log(`Membaca file excel: ${file.name}`);

    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            let successCount = 0;
            let failureCount = 0;

            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[0]) continue;

                const payload = {
                    id: String(row[0] || '').trim(),
                    name: String(row[1] || '').trim(),
                    kelas: String(row[2] || '').trim(),
                    kapasitas: parseInt(row[3], 10) || 1
                };

                // Validate if `kelas` fits the ENUM requirements in realistic scenarios, but letting the server drop it if fails
                if (!payload.id || !payload.name) {
                    failureCount++;
                    continue;
                }

                try {
                    await postData('ruangan.php', payload);
                    successCount++;
                } catch (err) {
                    console.error("Gagal saat import baris ke-", i, row, err);
                    failureCount++;
                }
            }

            showToast(`Import Selesai: ${successCount} berhasil, ${failureCount} gagal`, successCount > 0 ? 'success' : 'error');
            
            if (typeof initMasterRuangan === 'function') {
                initMasterRuangan();
            }

        } catch (error) {
            console.error(error);
            showToast('Gagal memproses/membaca file Excel.', 'error');
        } finally {
            document.getElementById('importRuanganExcel').value = '';
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// --- Excel Import/Export Functions for Dokter ---
function downloadTemplateDokter() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['Nomor RM', 'Nama Dokter', 'Spesialisasi', 'Kode Unit'],
        ['DR-001', 'Dr. Budi Santoso', 'Spesialis Anak', 'UNT-001'],
        ['DR-002', 'Dr. Siti Aminah', 'Spesialis Penyakit Dalam', 'UNT-002']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Auto-adjust column widths
    const colWidths = [{ wch: 15 }, { wch: 30 }, { wch: 25 }, { wch: 15 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Dokter");
    XLSX.writeFile(wb, "Template_Dokter.xlsx");
}

async function exportDokterToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('dokter.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data dokter untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'Nomor RM': item.id,
            'Nama Dokter': item.name,
            'Spesialisasi': item.spesialis,
            'Kode Unit': item.unit_id || '-'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 25 }, { wch: 15 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Dokter");
        
        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Dokter_${timestamp}.xlsx`);
    } catch (error) {
        showToast('Gagal mengekspor data.', 'error');
    }
}

async function handleImportDokterExcel(e) {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    
    const file = e.target.files[0];
    if (!file) return;

    console.log(`Membaca file excel: ${file.name}`);

    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            let successCount = 0;
            let failureCount = 0;

            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[0]) continue;

                const payload = {
                    id: String(row[0] || '').trim(),
                    name: String(row[1] || '').trim(),
                    spesialis: String(row[2] || '').trim(),
                    unit_id: String(row[3] || '').trim()
                };

                if (!payload.id || !payload.name) {
                    failureCount++;
                    continue;
                }

                try {
                    await postData('dokter.php', payload);
                    successCount++;
                } catch (err) {
                    console.error("Gagal saat import baris ke-", i, row, err);
                    failureCount++;
                }
            }

            showToast(`Import Selesai: ${successCount} berhasil, ${failureCount} gagal`, successCount > 0 ? 'success' : 'error');
            
            if (typeof initMasterDokter === 'function') {
                initMasterDokter();
            }

        } catch (error) {
            console.error(error);
            showToast('Gagal memproses/membaca file Excel.', 'error');
        } finally {
            document.getElementById('importDokterExcel').value = '';
        }
    };
    
    reader.readAsArrayBuffer(file);
}

// --- Excel Import/Export Functions for Pasien ---
function downloadTemplatePasien() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['No. RM', 'Nama Pasien', 'Tanggal Lahir (YYYY-MM-DD)', 'Jenis Kelamin', 'Status Pernikahan', 'Alamat'],
        ['12-34-56-78', 'Budi Santoso', '1990-05-15', 'Laki-laki', 'Belum Menikah', 'Jl. Merdeka No 10'],
        ['87-65-43-21', 'Siti Aminah', '1985-11-20', 'Perempuan', 'Sudah Menikah', 'Perum Nirwana Blok A']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    
    // Auto-adjust column widths
    const colWidths = [{ wch: 15 }, { wch: 30 }, { wch: 30 }, { wch: 15 }, { wch: 20 }, { wch: 40 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Pasien");
    XLSX.writeFile(wb, "Template_Pasien.xlsx");
}

async function exportPasienToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('pasien.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data pasien untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'No. RM': item.id,
            'Nama Pasien': item.name,
            'Tanggal Lahir': item.tgl_lahir,
            'Jenis Kelamin': item.jk,
            'Status Pernikahan': item.status_pernikahan,
            'Alamat': item.alamat || '-'
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        
        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 40 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Pasien");
        
        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Pasien_${timestamp}.xlsx`);
    } catch (error) {
        showToast('Gagal mengekspor data.', 'error');
    }
}

async function handleImportPasienExcel(e) {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    
    const file = e.target.files[0];
    if (!file) return;

    console.log(`Membaca file excel: ${file.name}`);

    const reader = new FileReader();
    reader.onload = async function(event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, {type: 'array'});
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            const json = XLSX.utils.sheet_to_json(worksheet, {header: 1});
            
            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            let successCount = 0;
            let failureCount = 0;

            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[0]) continue;

                // Handle arbitrary Excel Date Formats gracefully
                let birthDateString = String(row[2] || '').trim();
                if (typeof row[2] === 'number') {
                    // Excel serial date to JS Date
                    const utc_days  = Math.floor(row[2] - 25569);
                    const localDate = new Date(utc_days * 86400 * 1000);
                    birthDateString = localDate.toISOString().split('T')[0];
                }

                const payload = {
                    id: String(row[0] || '').trim(),
                    name: String(row[1] || '').trim(),
                    tgl_lahir: birthDateString,
                    jk: String(row[3] || '').trim(),
                    status_pernikahan: String(row[4] || '').trim(),
                    alamat: String(row[5] || '').trim()
                };

                if (!payload.id || !payload.name || !payload.tgl_lahir) {
                    failureCount++;
                    continue;
                }

                try {
                    await postData('pasien.php', payload);
                    successCount++;
                } catch (err) {
                    console.error("Gagal saat import baris ke-", i, row, err);
                    failureCount++;
                }
            }

            showToast(`Import Selesai: ${successCount} berhasil, ${failureCount} gagal`, successCount > 0 ? 'success' : 'error');
            
            if (typeof initMasterPasien === 'function') {
                initMasterPasien();
            }

        } catch (error) {
            console.error(error);
            showToast('Gagal memproses/membaca file Excel.', 'error');
        } finally {
            document.getElementById('importPasienExcel').value = '';
        }
    };
    
    reader.readAsArrayBuffer(file);
}
