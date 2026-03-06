/**
 * masterData.js
 * Logic for managing Master Data: Divisi, Ruangan, Dokumen, Pasien, and Dokter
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
                        'divisi': typeof initMasterDivisi === 'function' ? initMasterDivisi : null,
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
                'divisi': typeof initMasterDivisi === 'function' ? initMasterDivisi : null,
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

async function initMasterDivisi() {
    setupFormSubmission();
    const tbody = document.getElementById('tableBodyDivisi');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('divisi.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Belum ada data</td></tr>';
        return;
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
                    ${createActionButton('ph ph-trash', 'danger', `handleDelete('divisi', '${item.id}')`)}
                </div>
            </td>
        </tr>
    `).join('');

    tbody.innerHTML = rowsHtml;
}

async function initMasterRuangan() {
    setupFormSubmission();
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

    // 1. Populate the Select Dropdown for Divisi
    const selectDivisi = document.getElementById('dokumenDivisiId');
    if (selectDivisi) {
        selectDivisi.innerHTML = '<option value="" disabled selected>Memuat divisi...</option>';
        try {
            const divisiData = await fetchData('divisi.php');

            // Clear and set default option
            selectDivisi.innerHTML = '';
            const defaultOption = document.createElement('option');
            defaultOption.value = "";
            defaultOption.disabled = true;
            defaultOption.selected = true;
            defaultOption.textContent = "Pilih unit/divisi tujuan...";
            selectDivisi.appendChild(defaultOption);

            if (Array.isArray(divisiData) && divisiData.length > 0) {
                divisiData.forEach(div => {
                    const option = document.createElement('option');
                    option.value = div.id;
                    option.textContent = `${div.id} - ${div.name}`;
                    selectDivisi.appendChild(option);
                });
            }
        } catch (err) {
            console.error("Error fetching divisi for dokumen:", err);
            selectDivisi.innerHTML = '<option value="" disabled selected>Gagal memuat divisi</option>';
        }
    }

    // 2. Render Table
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
                <td><span class="tag tag-blue">${item.divisi_id}</span> ${item.divisi_name || '-'}</td>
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

    // 1. Populate the Datalist for Pasien and Divisi
    const listPasien = document.getElementById('pasienList');
    const inputDokterId = document.getElementById('dokterId');
    const inputDokterName = document.getElementById('dokterName');
    const listDivisi = document.getElementById('divisiList');

    if (listPasien && inputDokterId && inputDokterName) {
        listPasien.innerHTML = '';
        try {
            const pasienData = await fetchData('pasien.php');
            if (Array.isArray(pasienData) && pasienData.length > 0) {
                window.pasienDictionary = {}; // store for easy lookup
                pasienData.forEach(p => {
                    // Hanya tambahkan ke dalam list calon dokter jika is_doctor == false atau 0
                    if (!p.is_doctor || p.is_doctor === 0 || p.is_doctor === '0') {
                        const option = document.createElement('option');
                        option.value = p.id;
                        option.textContent = p.name;
                        listPasien.appendChild(option);
                        window.pasienDictionary[p.id] = p.name;
                    }
                });
            }

            // Sync ID with Name field
            inputDokterId.addEventListener('input', (e) => {
                const searchId = e.target.value;
                if (window.pasienDictionary && window.pasienDictionary[searchId]) {
                    inputDokterName.value = window.pasienDictionary[searchId];
                } else {
                    inputDokterName.value = '';
                }
            });

        } catch (err) {
            console.error("Error fetching pasien for dokter list:", err);
        }
    }

    const inputDivisiName = document.getElementById('dokterDivisiName');

    if (listDivisi && inputDivisiName) {
        listDivisi.innerHTML = '';
        try {
            const divisiData = await fetchData('divisi.php');
            if (Array.isArray(divisiData) && divisiData.length > 0) {
                window.divisiDictionary = {};
                divisiData.forEach(div => {
                    const option = document.createElement('option');
                    option.value = div.name;
                    listDivisi.appendChild(option);
                    window.divisiDictionary[div.name] = div.id;
                });
            }

            // Sync Name with ID field
            const hiddenDivisiId = document.getElementById('dokterDivisi');
            inputDivisiName.addEventListener('input', (e) => {
                const searchName = e.target.value;
                if (window.divisiDictionary && window.divisiDictionary[searchName]) {
                    if (hiddenDivisiId) hiddenDivisiId.value = window.divisiDictionary[searchName];
                    inputDivisiName.setCustomValidity(''); // Valid
                } else {
                    if (hiddenDivisiId) hiddenDivisiId.value = '';
                    inputDivisiName.setCustomValidity('Pilih Divisi dari daftar yang tersedia.');
                }
            });
        } catch (err) {
            console.error("Error fetching divisi:", err);
        }
    }

    // 2. Render Table
    const tbody = document.getElementById('tableBodyDokter');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('dokter.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    const rowsHtml = data.map((item, index) => {
        return `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium format-rm-display">${item.id}</td>
                <td class="font-semibold text-dark">${item.title ? item.title + '. ' : ''}${item.name}</td>
                <td>${item.spesialis}</td>
                <td>${item.divisi_name || '-'}</td>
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
