/**
 * masterData.js
 * Logic for managing Master Data: Unit, Ruangan, Dokumen, Pasien, and Dokter
 * Integrated with PHP backend API
 */

// API_BASE_URL is inherited from app.js

// Memory for dynamic lists to avoid redundant fetching
// Memory for dynamic lists to avoid redundant fetching - initialized in app.js

// --- DataTableManager ---
class DataTableManager {
    constructor(config) {
        this.data = config.data || [];
        this.filteredData = [...this.data];
        this.columns = config.columns || [];
        this.rowsPerPage = config.rowsPerPage || 10;
        this.currentPage = 1;
        this.sortColumn = null;
        this.sortDirection = 'asc';
        this.renderRow = config.renderRow;

        this.tbodyId = config.tbodyId;
        this.searchInputId = config.searchInputId;
        this.paginationContainerId = config.paginationContainerId;

        this.init();
    }

    init() {
        this.setupSearch();
        this.setupSorting();
        this.render();
    }

    setupSearch() {
        if (!this.searchInputId) return;
        const searchInput = document.getElementById(this.searchInputId);
        // Remove existing listener to prevent duplicates if re-initialized
        const newSearchInput = searchInput.cloneNode(true);
        searchInput.parentNode.replaceChild(newSearchInput, searchInput);

        newSearchInput.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            this.filteredData = this.data.filter(item => {
                return this.columns.some(col => {
                    return String(item[col] || '').toLowerCase().includes(term);
                });
            });
            this.currentPage = 1;
            this.render();
        });
    }

    setupSorting() {
        const tbody = document.getElementById(this.tbodyId);
        if (!tbody) return;
        const table = tbody.closest('table');
        if (!table) return;

        const headers = table.querySelectorAll('th.sortable');
        headers.forEach(th => {
            // Remove lingering event listener via clone if necessary, but since headers might not be recreated it's tricky.
            // Better to rely on just adding one, assuming init is called once per page load or we replace headers.
            // We can replace the thead to be safe, but simple way is to clone the 'th'.
            const newTh = th.cloneNode(true);
            th.parentNode.replaceChild(newTh, th);

            newTh.addEventListener('click', () => {
                const col = newTh.dataset.sort;
                if (!col) return;

                if (this.sortColumn === col) {
                    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortColumn = col;
                    this.sortDirection = 'asc';
                }

                // Update UI classes
                table.querySelectorAll('th.sortable').forEach(h => h.classList.remove('asc', 'desc'));
                newTh.classList.add(this.sortDirection);

                this.sortData();
                this.render();
            });
        });
    }

    sortData() {
        if (!this.sortColumn) return;

        this.filteredData.sort((a, b) => {
            let valA = a[this.sortColumn];
            let valB = b[this.sortColumn];

            if (!isNaN(valA) && !isNaN(valB)) {
                valA = Number(valA);
                valB = Number(valB);
            } else {
                valA = String(valA || '').toLowerCase();
                valB = String(valB || '').toLowerCase();
            }

            if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
    }

    render() {
        const tbody = document.getElementById(this.tbodyId);
        if (!tbody) return;

        const startIdx = (this.currentPage - 1) * this.rowsPerPage;
        const endIdx = startIdx + this.rowsPerPage;
        const currentData = this.filteredData.slice(startIdx, endIdx);

        if (currentData.length === 0) {
            tbody.innerHTML = `<tr><td colspan="10" style="text-align: center;">Tidak ada data</td></tr>`;
        } else {
            tbody.innerHTML = currentData.map((item, idx) => this.renderRow(item, startIdx + idx)).join('');
        }

        this.renderPagination();
    }

    renderPagination() {
        if (!this.paginationContainerId) return;
        const container = document.getElementById(this.paginationContainerId);
        if (!container) return;

        const totalPages = Math.ceil(this.filteredData.length / this.rowsPerPage);

        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        const startItem = (this.currentPage - 1) * this.rowsPerPage + 1;
        const endItem = Math.min(this.currentPage * this.rowsPerPage, this.filteredData.length);
        const totalItems = this.filteredData.length;

        let paginationHtml = `
            <div class="pagination">
                <div class="page-info">
                    Menampilkan ${startItem}-${endItem} dari ${totalItems} data
                </div>
                <div class="page-controls">
                    <button class="btn btn-outline btn-page" ${this.currentPage === 1 ? 'disabled' : ''} onclick="window.changePage('${this.tbodyId}', -1)">
                        <i class="ph ph-caret-left"></i>
                    </button>
        `;

        let startPage = Math.max(1, this.currentPage - 2);
        let endPage = Math.min(totalPages, startPage + 4);
        if (endPage - startPage < 4) {
            startPage = Math.max(1, endPage - 4);
        }

        for (let i = startPage; i <= endPage; i++) {
            const activeClass = i === this.currentPage ? 'active' : '';
            paginationHtml += `
                    <button class="btn btn-outline btn-page ${activeClass}" onclick="window.goToPage('${this.tbodyId}', ${i})">${i}</button>
            `;
        }

        paginationHtml += `
                    <button class="btn btn-outline btn-page" ${this.currentPage === totalPages ? 'disabled' : ''} onclick="window.changePage('${this.tbodyId}', 1)">
                        <i class="ph ph-caret-right"></i>
                    </button>
                </div>
            </div>
        `;

        container.innerHTML = paginationHtml;
    }
}

window.dataTables = window.dataTables || {};

window.changePage = function (tbodyId, delta) {
    const table = window.dataTables[tbodyId];
    if (table) {
        table.currentPage += delta;
        table.render();
    }
}

window.goToPage = function (tbodyId, pageNum) {
    const table = window.dataTables[tbodyId];
    if (table) {
        table.currentPage = pageNum;
        table.render();
    }
}

// --- Utility Functions ---

function showToast(message, type = 'success') {
    // A simple mock toast implementation. In a real app, you'd create a DOM element to show this.
    console.log(`[${type.toUpperCase()}] ${message}`);
    const prefix = type === 'error' ? 'Gagal' : 'Sukses';
    alert(`${prefix}: ${message}`);
}

// fetchData function removed as it is already declared in app.js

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

async function editDataAPI(endpoint, data) {
    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('Edit error:', error);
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
                let payload;

                if (tipeData === 'dokumen') {
                    payload = {
                        id: formData.get('id'),
                        name: formData.get('name'),
                        case_id: formData.get('case_id'),
                        unit_ids: Array.from(document.querySelectorAll('#dokumenUnitCheckboxes input:checked')).map(cb => cb.value)
                    };
                } else {
                    payload = Object.fromEntries(formData.entries());
                }

                try {
                    console.log(`[DEBUG] setupFormSubmission - Payload for ${tipeData}.php:`, payload);
                    await postData(`${tipeData}.php`, payload);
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

/**
 * initSearchableSelect
 * Converts a standard <select> into a custom searchable dropdown.
 * @param {string} selectId - The ID of the original select element.
 * @param {string} placeholder - Placeholder text for the display.
 */
window.initSearchableSelect = function (selectId, placeholder = 'Pilih...') {
    const originalSelect = document.getElementById(selectId);
    if (!originalSelect) return;

    // Remove any existing searchable container if already initialized
    const existingContainer = originalSelect.nextElementSibling;
    if (existingContainer && existingContainer.classList.contains('searchable-select-container')) {
        existingContainer.remove();
    }

    // Hide original select
    originalSelect.style.display = 'none';

    // Create custom container
    const container = document.createElement('div');
    container.className = 'searchable-select-container';

    // Create display element
    const display = document.createElement('div');
    display.className = 'searchable-select-display';
    display.innerHTML = `<span>${placeholder}</span><i class="ph ph-caret-down"></i>`;
    container.appendChild(display);

    // Create dropdown wrapper
    const dropdown = document.createElement('div');
    dropdown.className = 'searchable-select-dropdown';

    // Create search input
    const searchWrapper = document.createElement('div');
    searchWrapper.className = 'searchable-select-search-wrapper';
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = 'Cari...';
    searchWrapper.appendChild(searchInput);
    dropdown.appendChild(searchWrapper);

    // Create options list
    const optionsList = document.createElement('div');
    optionsList.className = 'searchable-select-options';
    dropdown.appendChild(optionsList);

    container.appendChild(dropdown);
    originalSelect.parentNode.insertBefore(container, originalSelect.nextSibling);

    // Function to populate options
    const updateOptions = (filter = '') => {
        optionsList.innerHTML = '';
        const options = Array.from(originalSelect.options).filter(opt => !opt.disabled);
        const filtered = options.filter(opt => opt.text.toLowerCase().includes(filter.toLowerCase()));

        if (filtered.length === 0) {
            optionsList.innerHTML = `<div class="searchable-select-option no-results">Tidak ada hasil</div>`;
            return;
        }

        filtered.forEach(opt => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'searchable-select-option';
            if (opt.value === originalSelect.value) optionDiv.classList.add('selected');
            optionDiv.textContent = opt.text;
            optionDiv.dataset.value = opt.value;

            optionDiv.onclick = (e) => {
                e.stopPropagation();
                if (originalSelect.multiple) {
                    opt.selected = !opt.selected;
                    syncTags();
                } else {
                    originalSelect.value = opt.value;
                    display.querySelector('span').textContent = opt.text;
                    container.classList.remove('active');
                }
                originalSelect.dispatchEvent(new Event('change', { bubbles: true }));
                updateOptions(); // Refresh selected state
            };

            optionsList.appendChild(optionDiv);
        });
    };

    // Re-sync tags if multiple
    const syncTags = () => {
        if (!originalSelect.multiple) return;
        display.innerHTML = '';
        display.classList.add('has-tags');

        const tagsWrapper = document.createElement('div');
        tagsWrapper.className = 'searchable-select-tags';

        const selectedOptions = Array.from(originalSelect.selectedOptions);
        if (selectedOptions.length === 0) {
            display.innerHTML = `<span>${placeholder}</span><i class="ph ph-caret-down"></i>`;
            display.classList.remove('has-tags');
        } else {
            selectedOptions.forEach(opt => {
                const tag = document.createElement('div');
                tag.className = 'searchable-select-tag';
                tag.innerHTML = `
                    <span>${opt.text}</span>
                    <div class="searchable-select-tag-remove" data-value="${opt.value}">
                        <i class="ph ph-x"></i>
                    </div>
                `;
                tag.querySelector('.searchable-select-tag-remove').onclick = (e) => {
                    e.stopPropagation();
                    opt.selected = false;
                    originalSelect.dispatchEvent(new Event('change', { bubbles: true }));
                    syncTags();
                    updateOptions();
                };
                tagsWrapper.appendChild(tag);
            });
            display.appendChild(tagsWrapper);

            // Fix: User appendChild instead of innerHTML += to preserve event listeners
            const caretIcon = document.createElement('i');
            caretIcon.className = 'ph ph-caret-down';
            display.appendChild(caretIcon);
        }
    };

    // Initial population
    updateOptions();
    if (originalSelect.multiple) syncTags();

    // Toggle dropdown
    display.onclick = (e) => {
        e.stopPropagation();
        const isActive = container.classList.contains('active');

        // Close all other searchable dropdowns first
        document.querySelectorAll('.searchable-select-container').forEach(c => c.classList.remove('active'));

        if (!isActive) {
            container.classList.add('active');
            searchInput.value = '';
            updateOptions();
            setTimeout(() => searchInput.focus(), 50);
        }
    };

    // Filter logic
    searchInput.oninput = (e) => {
        updateOptions(e.target.value);
    };

    // Click outside to close
    document.addEventListener('click', (e) => {
        if (!container.contains(e.target)) {
            container.classList.remove('active');
        }
    });

    // Handle external changes to original select (e.g. value change or data loading)
    const syncUI = () => {
        if (originalSelect.multiple) {
            syncTags();
        } else {
            const selectedOption = originalSelect.options[originalSelect.selectedIndex];
            if (selectedOption && !selectedOption.disabled && selectedOption.value !== "") {
                const span = display.querySelector('span');
                if (span) span.textContent = selectedOption.text;
                display.classList.remove('placeholder');
            } else {
                const span = display.querySelector('span');
                if (span) span.textContent = placeholder;
                display.classList.add('placeholder');
            }
        }
        updateOptions();
    };

    originalSelect.addEventListener('change', syncUI);

    const observer = new MutationObserver(() => {
        syncUI();
    });
    observer.observe(originalSelect, { childList: true });

    // Initial sync
    syncUI();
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

// --- Pop Up Edit Modal Logic ---

function openEditModal(type, id) {
    const tableKeys = {
        'unit': 'tableBodyUnit',
        'ruangan': 'tableBodyRuangan',
        'dokumen': 'tableBodyDokumen',
        'pasien': 'tableBodyPasien',
        'dokter': 'tableBodyDokter'
    };
    const tbodyId = tableKeys[type];
    const tableManager = window.dataTables[tbodyId];
    if (!tableManager) {
        showToast('Table manager not found.', 'error');
        return;
    }

    const data = tableManager.data.find(d => String(d.id) === String(id));
    if (!data) {
        showToast('Data tidak ditemukan.', 'error');
        return;
    }

    const modal = document.getElementById('globalEditModal');
    const title = document.getElementById('editModalTitle');
    const formContent = document.getElementById('editFormContent');
    const typeInput = document.getElementById('editFormTipe');
    const oldIdInput = document.getElementById('editFormOldId');

    typeInput.value = type;
    oldIdInput.value = id;
    formContent.innerHTML = '';

    const labels = {
        'unit': {
            title: 'Edit Unit', fields: [
                { id: 'id', label: 'Kode Unit', type: 'text', required: true, readonly: true },
                { id: 'name', label: 'Nama Unit', type: 'text', required: true },
                { id: 'deskripsi', label: 'Deskripsi Singkat', type: 'text', required: false }
            ]
        },
        'ruangan': {
            title: 'Edit Ruang Ranap', fields: [
                { id: 'id', label: 'Kode Ruangan', type: 'text', required: true, readonly: true },
                { id: 'name', label: 'Nama Ruangan', type: 'text', required: true },
                { id: 'kelas', label: 'Kelas Perawatan', type: 'select', required: true, options: ['Suite', 'VIP', 'Kelas 1', 'Kelas 2', 'Kelas 3', 'Intensif', 'Rawat Jalan', 'Perinatologi', 'Isolasi', 'Transit', 'Lainnya'] },
                { id: 'kapasitas', label: 'Kapasitas Tempat Tidur', type: 'number', required: true }
            ]
        },
        'dokumen': {
            title: 'Edit Jenis Dokumen', fields: [
                { id: 'id', label: 'Kode Dokumen', type: 'text', required: true, readonly: true },
                { id: 'name', label: 'Nama Dokumen', type: 'text', required: true },
                { id: 'case_id', label: 'Kasus Khusus', type: 'select', options: [] }, // Options populated dynamically
                { id: 'unit_ids', label: 'Unit-Unit Terkait', type: 'checkbox-group', required: true }
            ]
        },
        'pasien': {
            title: 'Edit Pasien', fields: [
                { id: 'id', label: 'No. Rekam Medis', type: 'text', required: true, readonly: true },
                { id: 'name', label: 'Nama Pasien', type: 'text', required: true },
                { id: 'tgl_lahir', label: 'Tanggal Lahir', type: 'date', required: true },
                { id: 'jk', label: 'Jenis Kelamin', type: 'select', required: true, options: ['Laki-laki', 'Perempuan'] },
                { id: 'status_pernikahan', label: 'Status Pernikahan', type: 'select', required: true, options: ['Belum Menikah', 'Sudah Menikah', 'Janda/Duda'] },
                { id: 'title', label: 'Gelar/Title (Terisi Otomatis)', type: 'text', readonly: true },
                { id: 'alamat', label: 'Alamat Lengkap', type: 'textarea' }
            ]
        },
        'dokter': {
            title: 'Edit Dokter', fields: [
                { id: 'id', label: 'Nomor Induk Dokter (NID)', type: 'text', required: true, readonly: true },
                { id: 'name', label: 'Nama Dokter', type: 'text', required: true },
                {
                    id: 'spesialis', label: 'Spesialisasi', type: 'select', required: true, options: [
                        'Spesialis Anak', 'Spesialis Penyakit Dalam', 'Spesialis Obstetri & Ginekologi', 'Spesialis Saraf',
                        'Spesialis Urologi', 'Spesialis Jantung dan Pembuluh Darah', 'Spesialis Telinga Hidung Tenggorok-Bedah Kepala Leher',
                        'Spesialis Kedokteran Jiwa atau Psikiatri', 'Spesialis Dermato', 'Spesialis Mata', 'Spesialis Gizi Klinik',
                        'Spesialis Radiologi', 'Spesialis Bedah', 'Spesialis Bedah Vaskuler', 'Spesialis Bedah Orthopaedi dan Traumatologi',
                        'Subspesialis Bedah Digestif', 'Spesialis Bedah Saraf', 'Spesialis Bedah Onkologi', 'Spesialis Bedah Anak',
                        'Spesialis Bedah Plastik', 'Spesialis Anestesiologi dan Terapi Intensif', 'Spesialis Kedokteran Fisik dan Rehabilitasi',
                        'Spesialis Patologi Klinik', 'Spesialis Patologi Anatomi', 'MCU dan Okupasi', 'Spesialis Kedokteran Olahraga',
                        'Gigi dan Mulut', 'Dokter Umum'
                    ]
                }
            ]
        }
    };

    const config = labels[type];
    if (!config) return;

    title.textContent = config.title;

    let html = '<div class="form-grid">';
    config.fields.forEach(field => {
        const val = data[field.id] || '';
        const reqStr = field.required ? 'required' : '';
        const roStr = field.readonly ? 'readonly style="background-color: var(--gray-100);"' : '';

        html += `<div class="form-group" style="${field.type === 'textarea' ? 'grid-column: 1 / -1;' : ''}">`;
        html += `<label class="form-label ${field.required ? 'required' : ''}">${field.label}</label>`;

        if (field.type === 'select') {
            html += `<select id="edit_${field.id}" name="${field.id}" class="form-control" ${reqStr} ${roStr}>`;
            field.options.forEach(opt => {
                html += `<option value="${opt}" ${opt === val ? 'selected' : ''}>${opt}</option>`;
            });
            html += `</select>`;
        } else if (field.type === 'checkbox-group') {
            html += `<div id="edit_${field.id}_container" class="checkbox-grid-container" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.5rem; padding: 0.825rem; border: 1px solid var(--border-color); border-radius: var(--radius-md);">`;
            html += `<p style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.875rem;">Memuat unit...</p>`;
            html += `</div>`;
        } else if (field.type === 'textarea') {
            html += `<textarea id="edit_${field.id}" name="${field.id}" class="form-control" ${reqStr} ${roStr}>${val}</textarea>`;
        } else if (field.type === 'datalist') {
            html += `<input list="${field.listId}" type="text" id="edit_${field.id}" name="${field.id}" value="${val}" class="form-control" ${reqStr} ${roStr} autocomplete="off">`;
        } else {
            html += `<input type="${field.type}" id="edit_${field.id}" name="${field.id}" value="${val}" class="form-control" ${reqStr} ${roStr}>`;
        }
        html += `</div>`;
    });
    html += '</div>';

    formContent.innerHTML = html;

    // Fetch cases dynamically for Dokumen
    if (type === 'dokumen') {
        const fetchCasesForEdit = async () => {
            const select = document.getElementById('edit_case_id');
            if (!select) return;

            try {
                const cases = await fetchData('master_case.php', true);
                const currentVal = data.case_id || '';
                
                select.innerHTML = '<option value="">- Umum / Tidak Ada -</option>';
                if (Array.isArray(cases)) {
                    cases.forEach(c => {
                        select.innerHTML += `<option value="${c.name}" ${c.name === currentVal ? 'selected' : ''}>${c.name}</option>`;
                    });
                }
            } catch (e) {
                console.error('Error fetching cases for edit', e);
            }
        };
        fetchCasesForEdit();

        const fetchUnitsForEdit = async () => {
            const container = document.getElementById('edit_unit_ids_container');
            if (!container) return;

            try {
                const units = await fetchData('unit.php');
                const selectedUnits = data.unit_ids || [];

                container.innerHTML = '';
                units.forEach(u => {
                    const checked = selectedUnits.includes(u.id) ? 'checked' : '';
                    container.innerHTML += `
                        <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.875rem;">
                            <input type="checkbox" name="unit_ids[]" value="${u.id}" ${checked}>
                            <span>${u.name}</span>
                        </label>
                    `;
                });
            } catch (e) {
                console.error('Error fetching units for edit', e);
                container.innerHTML = '<p style="color: var(--danger);">Gagal memuat unit</p>';
            }
        };
        fetchUnitsForEdit();
    }

    modal.classList.add('visible');
    document.body.style.overflow = 'hidden';
}

function closeEditModal() {
    const modal = document.getElementById('globalEditModal');
    if (modal) {
        modal.classList.remove('visible');
        document.body.style.overflow = '';
    }
}

async function submitEditForm() {
    const form = document.getElementById('editForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const formData = new FormData(form);
    let dataObj;
    const type = formData.get('tipe');

    if (type === 'dokumen') {
        dataObj = {
            id: formData.get('id'),
            name: formData.get('name'),
            case_id: formData.get('case_id'),
            unit_ids: Array.from(form.querySelectorAll('input[name="unit_ids[]"]:checked')).map(cb => cb.value)
        };
    } else {
        dataObj = Object.fromEntries(formData.entries());
        delete dataObj.tipe;
        delete dataObj.old_id;
    }

    try {
        await editDataAPI(`${type}.php`, dataObj);
        showToast('Data berhasil diperbarui!', 'success');
        closeEditModal();

        const initFunctions = {
            'unit': typeof initMasterUnit === 'function' ? initMasterUnit : null,
            'ruangan': typeof initMasterRuangan === 'function' ? initMasterRuangan : null,
            'dokumen': typeof initMasterDokumen === 'function' ? initMasterDokumen : null,
            'pasien': typeof initMasterPasien === 'function' ? initMasterPasien : null,
            'dokter': typeof initMasterDokter === 'function' ? initMasterDokter : null
        };
        if (initFunctions[type]) initFunctions[type]();
    } catch (error) {
        showToast('Gagal memperbarui data.', 'error');
    }
}

// --- Specific Page Initializers ---

async function initMasterUnit() {
    setupFormSubmission();

    // 2. Bind Excel Import Event Listener
    const btnImportUnitClick = document.getElementById('btnImportUnitClick');
    const inputImportUnitExcel = document.getElementById('importUnitExcel');

    if (btnImportUnitClick && inputImportUnitExcel) {
        const newFileInput = inputImportUnitExcel.cloneNode(true);
        inputImportUnitExcel.parentNode.replaceChild(newFileInput, inputImportUnitExcel);

        btnImportUnitClick.onclick = () => newFileInput.click();
        newFileInput.addEventListener('change', handleImportUnitExcel);
    }

    // 3. Render Table
    const tbody = document.getElementById('tableBodyUnit');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('unit.php', true);

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    window.dataTables['tableBodyUnit'] = new DataTableManager({
        data: data,
        columns: ['id', 'name', 'deskripsi'],
        tbodyId: 'tableBodyUnit',
        searchInputId: 'searchUnit',
        paginationContainerId: 'paginationUnit',
        renderRow: (item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium">${item.id}</td>
                <td class="font-semibold text-dark">${item.name}</td>
                <td>${item.deskripsi || '-'}</td>
                <td>
                    <div class="action-buttons">
                        ${createActionButton('ph ph-pencil-simple', '', `openEditModal('unit', '${item.id}')`)}
                        ${createActionButton('ph ph-trash', 'danger', `handleDelete('unit', '${item.id}')`)}
                    </div>
                </td>
            </tr>
        `
    });
}

async function initMasterRuangan() {
    setupFormSubmission();

    // Bind Excel Import Event Listener for Ruangan
    const btnImportRuanganClick = document.getElementById('btnImportRuanganClick');
    const inputImportRuanganExcel = document.getElementById('importRuanganExcel');

    if (btnImportRuanganClick && inputImportRuanganExcel) {
        const newFileInput = inputImportRuanganExcel.cloneNode(true);
        inputImportRuanganExcel.parentNode.replaceChild(newFileInput, inputImportRuanganExcel);

        btnImportRuanganClick.onclick = () => newFileInput.click();
        newFileInput.addEventListener('change', handleImportRuanganExcel);
    }

    const tbody = document.getElementById('tableBodyRuangan');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('ruangan.php', true);

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    window.dataTables['tableBodyRuangan'] = new DataTableManager({
        data: data,
        columns: ['id', 'name', 'kelas', 'kapasitas'],
        tbodyId: 'tableBodyRuangan',
        searchInputId: 'searchRuangan',
        paginationContainerId: 'paginationRuangan',
        renderRow: (item, index) => {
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
                            ${createActionButton('ph ph-pencil-simple', '', `openEditModal('ruangan', '${item.id}')`)}
                            ${createActionButton('ph ph-trash', 'danger', `handleDelete('ruangan', '${item.id}')`)}
                        </div>
                    </td>
                </tr>
            `;
        }
    });
}

async function initMasterDokumen() {
    setupFormSubmission();

    // 1.1 Populate Case Dropdown
    const caseSelect = document.getElementById('dokumenCase');
    if (caseSelect) {
        try {
            const caseData = await fetchData('master_case.php', true);
            caseSelect.innerHTML = '<option value="">- Umum / Tidak Ada -</option>';
            if (Array.isArray(caseData)) {
                caseData.forEach(c => {
                    caseSelect.innerHTML += `<option value="${c.name}">${c.name}</option>`;
                });
            }
        } catch (err) {
            console.error("Error fetching cases for dokumen:", err);
        }
    }

    // 1.2 Populate the Checkboxes for Multi-Unit selection
    const unitCheckboxes = document.getElementById('dokumenUnitCheckboxes');
    if (unitCheckboxes) {
        unitCheckboxes.innerHTML = '<p style="grid-column: 1/-1; color: var(--text-muted); font-size: 0.875rem;">Memuat unit...</p>';
        try {
            const unitData = await fetchData('unit.php', true);
            unitCheckboxes.innerHTML = '';
            if (Array.isArray(unitData) && unitData.length > 0) {
                unitData.forEach(div => {
                    const label = document.createElement('label');
                    label.style = "display: flex; align-items: center; gap: 0.5rem; cursor: pointer; font-size: 0.875rem;";
                    label.innerHTML = `
                        <input type="checkbox" name="unit_ids[]" value="${div.id}">
                        <span>${div.name}</span>
                    `;
                    unitCheckboxes.appendChild(label);
                });
            } else {
                unitCheckboxes.innerHTML = '<p style="grid-column: 1/-1; color: var(--danger);">Gagal memuat unit</p>';
            }
        } catch (err) {
            console.error("Error fetching unit for dokumen:", err);
            unitCheckboxes.innerHTML = '<p style="grid-column: 1/-1; color: var(--danger);">Gagal memuat unit</p>';
        }
    }

    // 2. Bind Excel Import Event Listener
    const btnImportClick = document.getElementById('btnImportDokumenClick');
    const inputImportExcel = document.getElementById('importDokumenExcel');

    if (btnImportClick && inputImportExcel) {
        const newFileInput = inputImportExcel.cloneNode(true);
        inputImportExcel.parentNode.replaceChild(newFileInput, inputImportExcel);

        btnImportClick.onclick = () => newFileInput.click();
        newFileInput.addEventListener('change', handleImportDokumenExcel);
    }

    // 3. Render Table
    const tbody = document.getElementById('tableBodyDokumen');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('dokumen.php', true);

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    window.dataTables['tableBodyDokumen'] = new DataTableManager({
        data: data,
        columns: ['id', 'name', 'unit_id', 'unit_name'],
        tbodyId: 'tableBodyDokumen',
        searchInputId: 'searchDokumen',
        paginationContainerId: 'paginationDokumen',
        renderRow: (item, index) => {
            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${item.id}</td>
                    <td class="font-semibold text-dark">${item.name}</td>
                    <td><span class="tag ${item.case_id ? 'tag-purple' : 'tag-gray'}">${item.case_id || 'Umum'}</span></td>
                    <td>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
                            ${item.units && item.units.length > 0
                    ? item.units.map(u => `<span class="tag tag-blue" style="font-size: 0.7rem;">${u}</span>`).join('')
                    : '<span class="text-muted" style="font-size: 0.75rem;">- Tanpa Unit -</span>'}
                        </div>
                    </td>
                    <td>
                        <div class="action-buttons">
                            ${createActionButton('ph ph-pencil-simple', '', `openEditModal('dokumen', '${item.id}')`)}
                            ${createActionButton('ph ph-trash', 'danger', `handleDelete('dokumen', '${item.id}')`)}
                        </div>
                    </td>
                </tr>
            `;
        }
    });
}

async function initMasterPasien() {
    if (typeof setupFormSubmission === 'function') setupFormSubmission();

    // Bind Excel Import Event Listener for Pasien
    const btnImportPasienClick = document.getElementById('btnImportPasienClick');
    const inputImportPasienExcel = document.getElementById('importPasienExcel');

    if (btnImportPasienClick && inputImportPasienExcel) {
        const newFileInput = inputImportPasienExcel.cloneNode(true);
        inputImportPasienExcel.parentNode.replaceChild(newFileInput, inputImportPasienExcel);

        btnImportPasienClick.onclick = () => newFileInput.click();
        newFileInput.addEventListener('change', handleImportPasienExcel);
    }

    const tbody = document.getElementById('tableBodyPasien');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('pasien.php', true);

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    window.dataTables['tableBodyPasien'] = new DataTableManager({
        data: data,
        columns: ['id', 'name', 'jk', 'tgl_lahir'],
        tbodyId: 'tableBodyPasien',
        searchInputId: 'searchPasien',
        paginationContainerId: 'paginationPasien',
        renderRow: (item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td class="font-medium format-rm-display">${item.id}</td>
                <td class="font-semibold text-dark">${item.title ? item.title + '. ' : ''}${item.name}</td>
                <td>${item.jk}</td>
                <td>${item.tgl_lahir}</td>
                <td>
                    <div class="action-buttons">
                        ${createActionButton('ph ph-pencil-simple', '', `openEditModal('pasien', '${item.id}')`)}
                        ${createActionButton('ph ph-trash', 'danger', `handleDelete('pasien', '${item.id}')`)}
                    </div>
                </td>
            </tr>
        `
    });
}

async function initMasterDokter() {
    if (typeof setupFormSubmission === 'function') setupFormSubmission();

    // Bind Excel Import Event Listener for Dokter
    const btnImportDokterClick = document.getElementById('btnImportDokterClick');
    const inputImportDokterExcel = document.getElementById('importDokterExcel');

    if (btnImportDokterClick && inputImportDokterExcel) {
        const newFileInput = inputImportDokterExcel.cloneNode(true);
        inputImportDokterExcel.parentNode.replaceChild(newFileInput, inputImportDokterExcel);

        btnImportDokterClick.onclick = () => newFileInput.click();
        newFileInput.addEventListener('change', handleImportDokterExcel);
    }


    const tbody = document.getElementById('tableBodyDokter');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Memuat data...</td></tr>';

    const data = await fetchData('dokter.php');

    if (!Array.isArray(data) || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Belum ada data</td></tr>';
        return;
    }

    window.dataTables['tableBodyDokter'] = new DataTableManager({
        data: data,
        columns: ['id', 'name', 'spesialis'],
        tbodyId: 'tableBodyDokter',
        searchInputId: 'searchDokter',
        paginationContainerId: 'paginationDokter',
        renderRow: (item, index) => {
            return `
                <tr>
                    <td>${index + 1}</td>
                    <td class="font-medium format-rm-display">${item.id}</td>
                    <td class="font-semibold text-dark">${item.title ? item.title + '. ' : ''}${item.name}</td>
                    <td>${item.spesialis}</td>
                    <td>
                        <div class="action-buttons">
                            ${createActionButton('ph ph-pencil-simple', '', `openEditModal('dokter', '${item.id}')`)}
                            ${createActionButton('ph ph-trash', 'danger', `handleDelete('dokter', '${item.id}')`)}
                        </div>
                    </td>
                </tr>
            `;
        }
    });
}

// --- Excel Import/Export Functions for Dokumen ---
async function downloadTemplateDokumen() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }

    try {
        // Sheet 1: Template Data
        const templateData = [
            ['Kode Dokumen', 'Nama Dokumen', 'ID Unit Terkait (Pisahkan dengan koma jika > 1)', 'ID Kasus (Opsional)'],
            ['DOK-001', 'Resume Medis', 'DIV-01', ''],
            ['DOK-002', 'Laporan Operasi', 'DIV-02, DIV-03', 'OPT']
        ];
        const wsTemplate = XLSX.utils.aoa_to_sheet(templateData);
        wsTemplate['!cols'] = [{ wch: 15 }, { wch: 30 }, { wch: 40 }, { wch: 20 }];

        // Sheet 2: Unit Reference List
        const unitData = await fetchData('unit.php');
        const referenceData = [['ID Unit', 'Nama Unit']];
        if (Array.isArray(unitData)) {
            unitData.forEach(u => referenceData.push([u.id, u.name]));
        } else {
            referenceData.push(['Gagal memuat data unit', '']);
        }
        const wsReference = XLSX.utils.aoa_to_sheet(referenceData);
        wsReference['!cols'] = [{ wch: 20 }, { wch: 35 }];

        // Sheet 3: Case Reference List
        const caseData = await fetchData('master_case.php');
        const caseRefData = [['ID Kasus', 'Nama Kasus']];
        if (Array.isArray(caseData)) {
            caseData.forEach(c => caseRefData.push([c.id, c.name]));
        } else {
            caseRefData.push(['Gagal memuat data kasus', '']);
        }
        const wsCaseRef = XLSX.utils.aoa_to_sheet(caseRefData);
        wsCaseRef['!cols'] = [{ wch: 20 }, { wch: 35 }];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, wsTemplate, "Template Dokumen");
        XLSX.utils.book_append_sheet(wb, wsReference, "Daftar Unit Reference");
        XLSX.utils.book_append_sheet(wb, wsCaseRef, "Daftar Kasus Reference");

        XLSX.writeFile(wb, "Template_Master_Dokumen_MultiUnit.xlsx");
        showToast('Template berhasil diunduh.', 'success');
    } catch (err) {
        console.error("Gagal membuat template:", err);
        showToast('Gagal memproses pembuatan template.', 'error');
    }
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
            'ID Kasus': item.case_id || '-',
            'ID Unit Terkait': Array.isArray(item.unit_ids) ? item.unit_ids.join(', ') : (item.unit_id || '-'),
            'Nama Unit': Array.isArray(item.units) ? item.units.join(', ') : (item.unit_name || '-')
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);

        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 15 }, { wch: 25 }, { wch: 30 }];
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
    reader.onload = async function (event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            // Convert to json, reading array of arrays structure
            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            if (json.length <= 1) {
                showToast('File Excel kosong atau tidak sesuai.', 'error');
                return;
            }

            // Temukan indeks kolom secara dinamis dari baris pertama (header)
            const headers = (json[0] || []).map(h => String(h).toLowerCase().trim());
            
            const colIdx = {
                id: headers.findIndex(h => h.includes('kode')),
                name: headers.findIndex(h => h.includes('nama') && !h.includes('unit')),
                case: headers.findIndex(h => h.includes('kasus')),
                unit: headers.findIndex(h => h.includes('unit') && h.includes('id'))
            };

            // Jika tidak menggunakan template baru, gunakan fallback indeks lama
            if (colIdx.id === -1) colIdx.id = 0;
            if (colIdx.name === -1) colIdx.name = 1;
            if (colIdx.unit === -1) colIdx.unit = 2;
            if (colIdx.case === -1) colIdx.case = 3;

            let successCount = 0;
            let failureCount = 0;

            // Start from index 1 to skip header row
            for (let i = 1; i < json.length; i++) {
                const row = json[i];
                if (!row || row.length === 0 || !row[colIdx.id]) continue; // Skip empty rows

                const payload = {
                    id: String(row[colIdx.id] || '').trim(),
                    name: String(row[colIdx.name] || '').trim(),
                    unit_ids: Array.from(new Set(String(row[colIdx.unit] || '').split(',').map(u => u.trim()).filter(u => u !== ""))),
                    case_id: String(row[colIdx.case] || '').trim() || null
                };

                if (!payload.id || !payload.name) {
                    failureCount++;
                    continue;
                }

                try {
                    // Coba update (PUT) terlebih dahulu
                    await editDataAPI('dokumen.php', payload);
                    successCount++;
                } catch (updateErr) {
                    try {
                        // Jika update gagal (misal data tidak ada), coba insert (POST)
                        await postData('dokumen.php', payload);
                        successCount++;
                    } catch (insertErr) {
                        console.error("Gagal saat import baris ke-", i, row, insertErr);
                        failureCount++;
                    }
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
    reader.onload = async function (event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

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

/// --- Excel Import/Export Functions for Ruang Ranap ---
function downloadTemplateRuangan() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    const templateData = [
        ['Kode Ruang Ranap', 'Nama Ruang Ranap', 'Kelas', 'Kapasitas'],
        ['RU-001', 'Melati VIP', 'VIP', 1],
        ['RU-002', 'Mawar 1', 'Kelas 1', 2]
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);

    // Auto-adjust column widths
    const colWidths = [{ wch: 20 }, { wch: 30 }, { wch: 20 }, { wch: 15 }];
    ws['!cols'] = colWidths;

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Ruang Ranap");
    XLSX.writeFile(wb, "Template_Ruang_Ranap.xlsx");
}

async function exportRuanganToExcel() {
    if (typeof XLSX === 'undefined') {
        showToast('Library Excel (SheetJS) belum dimuat.', 'error');
        return;
    }
    try {
        const data = await fetchData('ruangan.php');
        if (!Array.isArray(data) || data.length === 0) {
            showToast('Tidak ada data ruang ranap untuk diekspor.', 'error');
            return;
        }

        const exportData = data.map((item, index) => ({
            'No': index + 1,
            'Kode Ruang Ranap': item.id,
            'Nama Ruang Ranap': item.name,
            'Kelas': item.kelas,
            'Kapasitas': parseInt(item.kapasitas, 10)
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);

        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 20 }, { wch: 30 }, { wch: 20 }, { wch: 15 }];
        ws['!cols'] = colWidths;

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data Ruang Ranap");

        // Generate timestamp
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;

        XLSX.writeFile(wb, `Data_Ruang_Ranap_${timestamp}.xlsx`);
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
    reader.onload = async function (event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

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
        ['Nomor RM', 'Nama Dokter', 'Spesialisasi'],
        ['DR-001', 'Dr. Budi Santoso', 'Spesialis Anak'],
        ['DR-002', 'Dr. Siti Aminah', 'Spesialis Penyakit Dalam']
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);

    // Auto-adjust column widths
    const colWidths = [{ wch: 15 }, { wch: 30 }, { wch: 35 }];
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
            'Spesialisasi': item.spesialis
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);

        // Auto-adjust column widths
        const colWidths = [{ wch: 5 }, { wch: 15 }, { wch: 30 }, { wch: 35 }];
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
    reader.onload = async function (event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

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
                    spesialis: String(row[2] || '').trim()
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
    reader.onload = async function (event) {
        try {
            const data = new Uint8Array(event.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];

            const json = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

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
                    const utc_days = Math.floor(row[2] - 25569);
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

// ==========================================
// --- TRANSAKSI RM (ANALISIS DOKUMEN) LOGIC ---
// ==========================================

async function initMasterKunjungan() {
    console.log('[DEBUG] initMasterKunjungan START');

    // 1. Set current date fields
    const today = new Date().toISOString().split('T')[0];
    const tglMasuk = document.getElementById('tglMasuk');
    const tglKeluar = document.getElementById('tglKeluar');
    const tglTerimaRM = document.getElementById('tglTerimaRM');

    console.log('[DEBUG] Date inputs found:', { tglMasuk: !!tglMasuk, tglKeluar: !!tglKeluar });

    if (tglMasuk) tglMasuk.value = today;
    if (tglKeluar) tglKeluar.value = today;
    if (tglTerimaRM) tglTerimaRM.value = today;


    // 2. Fetch Ruangan for dropdown
    const selectRuangan = document.getElementById('ruanganId');
    if (selectRuangan) {
        let html = '<option value="" disabled selected>Pilih Ruang Perawatan...</option>';
        try {
            console.log('[DEBUG] Fetching ruangan.php...');
            const data = await fetchData('ruangan.php');
            console.log('[DEBUG] rungan data received:', data);
            if (Array.isArray(data) && data.length > 0) {
                data.forEach(r => html += `<option value="${r.id}">${r.name}</option>`);
                // Backup for unit logic
                unitOptionsMemory = data;
            } else {
                html = '<option value="" disabled selected>Tidak ada data ruangan</option>';
            }
        } catch (e) {
            console.error('[ERROR] Ruangan fetch failed', e);
            html = '<option value="" disabled selected>Gagal memuat ruangan</option>';
        }
        selectRuangan.innerHTML = html;
        initSearchableSelect('ruanganId', 'Pilih Ruang Perawatan...');
        console.log('[DEBUG] initSearchableSelect called for ruanganId');

        try {
            const allUnits = await fetchData('unit.php');
            if (Array.isArray(allUnits)) unitOptionsMemory = allUnits;
        } catch (e) { console.warn("Unit fetch fallback", e); }
    }

    // 3. Pre-fetch Dokumen list
    try {
        const docList = await fetchData('dokumen.php');
        if (Array.isArray(docList)) {
            dokumenOptionsMemory = docList.map(d => `<option value="${d.id}">${d.id} - ${d.name}</option>`).join('');
        }
    } catch (e) { console.error('Dokumen list failed', e); }

    // 4. Fetch Dokter
    const selectDpjp = document.getElementById('dpjpName');
    const selectTerlibat = document.getElementById('dokterTerlibat');
    if (selectDpjp || selectTerlibat) {
        try {
            console.log('[DEBUG] Fetching dokter.php...');
            const dokterData = await fetchData('dokter.php');
            console.log('[DEBUG] dokter data received:', dokterData);

            let optionsHtml = '';
            if (Array.isArray(dokterData) && dokterData.length > 0) {
                optionsHtml = dokterData.map(d => `<option value="${d.name}">${d.name} (${d.spesialis})</option>`).join('');
            } else {
                optionsHtml = '<option value="" disabled>Tidak ada data dokter</option>';
            }

            if (selectDpjp) {
                selectDpjp.innerHTML = '<option value="" disabled selected>Pilih Dokter DPJP...</option>' + optionsHtml;
                initSearchableSelect('dpjpName', 'Pilih Dokter DPJP...');
                console.log('[DEBUG] initSearchableSelect called for dpjpName');
            }
            if (selectTerlibat) {
                selectTerlibat.innerHTML = optionsHtml;
                initSearchableSelect('dokterTerlibat', 'Pilih Dokter Terlibat...');
            }
        } catch (e) {
            console.error('[ERROR] Dokter list failed', e);
            if (selectDpjp) {
                selectDpjp.innerHTML = '<option value="" disabled selected>Gagal memuat dokter</option>';
                initSearchableSelect('dpjpName', 'Pilih Dokter DPJP...');
            }
        }
    }

    // 5. Setup Autofill & Events
    setupPasienAutofill();
    const statusGroup = document.getElementById('statusKasusGroup');
    if (statusGroup) {
        statusGroup.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', () => autoPopulateDocuments());
        });
    }

    // 6. Initial population
    await autoPopulateDocuments();

    // 7. Sync events
    if (selectDpjp) selectDpjp.addEventListener('change', syncAllDokterToTersangka);
    if (selectTerlibat) selectTerlibat.addEventListener('change', syncAllDokterToTersangka);

    console.log('[DEBUG] initMasterKunjungan FINISHED');
}

/**
 * Synchronizes all document tersangka tags that are marked as 'doctor'
 * with the currently selected DPJP name and Dokter Terlibat names.
 */
function syncAllDokterToTersangka(dpjpId = 'dpjpName', terlibatId = 'dokterTerlibat', targetTbodyId = 'tbodyDokumenMasuk') {
    const dpjpVal = document.getElementById(dpjpId)?.value || "";
    const terlibatSelect = document.getElementById(terlibatId);
    const terlibatVals = terlibatSelect ? Array.from(terlibatSelect.selectedOptions).map(o => o.value) : [];

    const tbody = document.getElementById(targetTbodyId);
    if (!tbody) return;

    const tersangkaSelects = tbody.querySelectorAll('select[name="pengisi_tersangka[]"]');

    tersangkaSelects.forEach(sel => {
        const tr = sel.closest('tr');
        const docSelect = tr.querySelector('select[name="dokumen_id[]"]');
        if (docSelect) {
            handleDokumenSelect(docSelect);
        }
    });
}
window.syncAllDokterToTersangka = syncAllDokterToTersangka;

/**
 * Automatically populates the document table based on selected categories
 */
async function autoPopulateDocuments(groupEl = null, targetTbodyId = 'tbodyDokumenMasuk') {
    const statusGroup = groupEl || document.getElementById('statusKasusGroup');
    if (!statusGroup) return;

    const checkedPills = statusGroup.querySelectorAll('input[type="checkbox"]:checked');
    const categories = ['Wajib'];
    checkedPills.forEach(cb => {
        let catValue = cb.value;
        if (catValue === 'VK') catValue = 'Persalinan'; // Sync with DB migration name
        categories.push(catValue);
    });

    try {
        const url = `dokumen.php?categories=${encodeURIComponent(categories.join(','))}`;
        const requiredDocs = await fetchData(url);
        const requiredIds = requiredDocs.map(d => d.id);

        const tbody = document.getElementById(targetTbodyId);
        if (!tbody) return;

        // --- 1. Cleanup Phase (Remove unneeded automated rows) ---
        const currentRows = Array.from(tbody.querySelectorAll('tr'));
        currentRows.forEach(row => {
            const isAuto = row.dataset.auto === 'true';
            const sel = row.querySelector('select[name="dokumen_id[]"]');
            const docId = sel ? sel.value : "";

            // Remove if it's an auto-added row but its document is no longer in the required set
            if (isAuto && docId && !requiredIds.includes(docId)) {
                row.remove();
            }
        });

        // --- 2. Addition Phase (Add missing required rows) ---
        // Refresh existing IDs after cleanup (excluding rows that are currently being added)
        const getRemainingIds = () => Array.from(tbody.querySelectorAll('tr'))
            .map(row => {
                const sel = row.querySelector('select[name="dokumen_id[]"]');
                return sel ? sel.value : "";
            }).filter(id => id !== "");

        for (const doc of requiredDocs) {
            if (!getRemainingIds().includes(doc.id)) {
                await addDokumenRow(doc.id, true, targetTbodyId);
            }
        }

        // --- 3. Re-index row numbers ---
        reindexDokumenRows(targetTbodyId);

    } catch (err) {
        console.error("Auto-populate failed:", err);
    }
}
window.autoPopulateDocuments = autoPopulateDocuments;

function reindexDokumenRows(targetTbodyId = 'tbodyDokumenMasuk') {
    const tbody = document.getElementById(targetTbodyId);
    if (!tbody) return;
    Array.from(tbody.children).forEach((row, index) => {
        const rowNumCol = row.querySelector('.row-number');
        if (rowNumCol) rowNumCol.textContent = index + 1;
    });
    // Refresh pagination only for the main analysis table
    if (targetTbodyId === 'tbodyDokumenMasuk' && typeof renderDokumenPagination === 'function') {
        renderDokumenPagination();
    }
}
window.reindexDokumenRows = reindexDokumenRows;

/** Pagination state for the dokumen analysis table */
window._dokumenPage = window._dokumenPage || 1;
const DOKUMEN_PAGE_SIZE = 10;

/**
 * Renders at most DOKUMEN_PAGE_SIZE rows of tbodyDokumenMasuk,
 * hiding the rest via display:none. Draws pagination controls
 * in #paginasiDokumenMasuk styled identically to the master-data tables.
 */
function renderDokumenPagination(targetTbodyId = 'tbodyDokumenMasuk') {
    const tbody = document.getElementById(targetTbodyId);
    if (!tbody) return;

    const navId = targetTbodyId === 'tbodyDokumenMasuk' ? 'paginasiDokumenMasuk' : 'paginasiEditDokumen';
    const container = document.getElementById(navId);
    if (!container) return;

    const allRows = Array.from(tbody.children);
    const total = allRows.length;
    const totalPages = Math.max(1, Math.ceil(total / DOKUMEN_PAGE_SIZE));

    // Get current page state
    let page = targetTbodyId === 'tbodyDokumenMasuk' ? (window._dokumenPage || 1) : (window._editDokumenPage || 1);

    // Clamp current page
    if (page > totalPages) page = totalPages;
    if (page < 1) page = 1;

    // Save back to global
    if (targetTbodyId === 'tbodyDokumenMasuk') window._dokumenPage = page;
    else window._editDokumenPage = page;

    const startIdx = (page - 1) * DOKUMEN_PAGE_SIZE;
    const endIdx = startIdx + DOKUMEN_PAGE_SIZE;

    // Show / hide rows
    allRows.forEach((row, i) => {
        row.style.display = (i >= startIdx && i < endIdx) ? '' : 'none';
    });

    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    const startItem = startIdx + 1;
    const endItem = Math.min(endIdx, total);

    let html = `
        <div class="pagination">
            <div class="page-info">Menampilkan ${startItem}–${endItem} dari ${total} dokumen</div>
            <div class="page-controls">
                <button class="btn btn-outline btn-page" ${page === 1 ? 'disabled' : ''}
                    onclick="window.goDokumenPage(${page - 1}, '${targetTbodyId}')">
                    <i class="ph ph-caret-left"></i>
                </button>`;

    const maxButtons = 5;
    let startPage = Math.max(1, page - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);
    if (endPage - startPage < maxButtons - 1) startPage = Math.max(1, endPage - maxButtons + 1);

    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="btn btn-outline btn-page ${i === page ? 'active' : ''}"
            onclick="window.goDokumenPage(${i}, '${targetTbodyId}')">${i}</button>`;
    }

    html += `
                <button class="btn btn-outline btn-page" ${page === totalPages ? 'disabled' : ''}
                    onclick="window.goDokumenPage(${page + 1}, '${targetTbodyId}')">
                    <i class="ph ph-caret-right"></i>
                </button>
            </div>
        </div>`;

    container.innerHTML = html;
}
window.renderDokumenPagination = renderDokumenPagination;

/** Jump to a specific page of the dokumen table */
window.goDokumenPage = function (page, targetTbodyId = 'tbodyDokumenMasuk') {
    if (targetTbodyId === 'tbodyDokumenMasuk') window._dokumenPage = page;
    else window._editDokumenPage = page;
    
    renderDokumenPagination(targetTbodyId);
    // Re-measure marquee for rows that just became visible
    refreshAllVisibleDokLabels(targetTbodyId);
};

function refreshAllVisibleDokLabels(targetTbodyId = 'tbodyDokumenMasuk') {
    const tbody = document.getElementById(targetTbodyId);
    if (!tbody) return;
    Array.from(tbody.querySelectorAll('tr')).forEach(row => {
        if (row.style.display === 'none') return; // skip hidden rows
        const select = row.querySelector('select[name="dokumen_id[]"]');
        if (select) refreshDokLabel(select);
    });
}

function setupPasienAutofill() {
    const searchInput = document.getElementById('searchPasienRM');
    const resultsUl = document.getElementById('searchPasienResults');
    const idInput = document.getElementById('pasienId');
    const nameInput = document.getElementById('pasienName');

    if (!searchInput) return;

    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const q = e.target.value.trim();
        if (q.length < 2) {
            resultsUl.style.display = 'none';
            return;
        }

        debounceTimer = setTimeout(async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/search_pasien.php?q=${encodeURIComponent(q)}`);
                const data = await response.json();
                resultsUl.innerHTML = '';
                if (data.length > 0) {
                    data.forEach(p => {
                        const li = document.createElement('li');
                        li.className = 'autocomplete-item';
                        let ageStr = '';
                        if (p.tgl_lahir) {
                            const age = new Date().getFullYear() - new Date(p.tgl_lahir).getFullYear();
                            ageStr = ` • ${age} Thn`;
                        }
                        li.innerHTML = `<strong>${p.id}</strong><span>${p.name}${p.jk ? ` • ${p.jk}` : ''}${ageStr}</span>`;
                        li.onclick = () => {
                            idInput.value = p.id;
                            nameInput.value = p.name;
                            searchInput.value = '';
                            resultsUl.style.display = 'none';
                            // Trigger button validation explicitly since pasienId is readonly
                            window.validateStep1Button?.();
                        };
                        resultsUl.appendChild(li);
                    });
                    resultsUl.style.display = 'block';
                } else {
                    resultsUl.innerHTML = '<li class="autocomplete-item"><span style="text-align:center;color:var(--danger);">Pencarian tidak ditemukan</span></li>';
                    resultsUl.style.display = 'block';
                }
            } catch (err) { console.error("Autofill error:", err); }
        }, 300);
    });

    // Validation monitoring for Wizard Step 1
    const formStep1 = document.getElementById('formKunjunganData');
    if (formStep1) {
        formStep1.addEventListener('input', () => window.validateStep1Button?.());
        formStep1.addEventListener('change', () => window.validateStep1Button?.());
        // Run once on init (date fields are pre-filled, but pasienId is still empty)
        setTimeout(() => window.validateStep1Button?.(), 600);
    }

    document.addEventListener('click', (e) => {
        if (e.target !== searchInput && e.target !== resultsUl) resultsUl.style.display = 'none';
    });
}

/**
 * Standalone validator for Step 1 "Selanjutnya" button.
 * Called explicitly after any programmatic field update (e.g. autocomplete, searchable select).
 */
window.validateStep1Button = function () {
    const btnNext = document.getElementById('btnLanjutDokumen');
    if (!btnNext) return;

    // Check every [required] field in the Step 1 form
    const formStep1 = document.getElementById('formKunjunganData');
    if (!formStep1) return;

    const requiredInputs = formStep1.querySelectorAll('[required]');
    let isValid = true;
    requiredInputs.forEach(input => {
        if (!input.value || input.value.trim() === '') isValid = false;
    });

    if (isValid) {
        btnNext.classList.remove('is-pending');
    } else {
        btnNext.classList.add('is-pending');
    }
};

function refreshDokLabel(select) {
    const wrapper = select.closest('.dok-select-wrapper');
    if (!wrapper) return;
    const display = wrapper.querySelector('.dok-select-display');
    const textZone = display.querySelector('.dok-select-text-zone');
    const selectedOptions = Array.from(select.selectedOptions);
    const selectedText = selectedOptions.length > 0 ? selectedOptions[0].text : "Pilih Dokumen...";

    // Clear previous
    textZone.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'dok-select-text';
    span.textContent = selectedText;
    textZone.appendChild(span);
}

window.addDokumenRow = async function (docId = null, isAuto = false, targetTbodyId = 'tbodyDokumenMasuk') {
    const tbody = document.getElementById(targetTbodyId);
    const rowCount = tbody.children.length;

    // Ensure options are loaded
    if (!window.dokumenOptionsMemory) {
        try {
            const docList = await fetchData('dokumen.php');
            if (Array.isArray(docList)) {
                window.dokumenOptionsMemory = docList.map(d => `<option value="${d.id}">${d.id} - ${d.name}</option>`).join('');
            }
        } catch (e) { console.error(e); }
    }

    const tr = document.createElement('tr');
    if (isAuto) tr.dataset.auto = 'true';
    const uniqueId = `dokumen_id_${Date.now()}_${rowCount}`;
    const tersangkaId = `tersangka_id_${Date.now()}_${rowCount}`;

    tr.innerHTML = `
        <td class="row-number" style="text-align:center; font-weight:500;">${rowCount + 1}</td>
        <td class="col-dokumen-name">
            <div class="dok-select-wrapper">
                <div class="dok-select-display" id="disp_${uniqueId}">
                    <div class="dok-select-text-zone">
                        <span class="dok-select-text">Pilih Dokumen...</span>
                    </div>
                    <i class="ph ph-caret-down dok-select-caret"></i>
                </div>
                <select id="${uniqueId}" name="dokumen_id[]" class="select-dokumen-native" required
                    onchange="handleDokumenSelect(this)"
                    onfocus="document.getElementById('disp_${uniqueId}')?.classList.add('is-focused')"
                    onblur="document.getElementById('disp_${uniqueId}')?.classList.remove('is-focused')">
                    <option value="" disabled ${!docId ? 'selected' : ''}>Pilih Dokumen...</option>
                    ${dokumenOptionsMemory || '<option value="" disabled>Gagal memuat list, refresh halaman.</option>'}
                </select>
            </div>
        </td>
        <td class="col-checklist"><input type="checkbox" name="cek_idt[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_waktu[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_nama[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_tdok[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_tper[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_tpas[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_terbaca[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_singkatan[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_koreksi[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-checklist"><input type="checkbox" name="cek_bagian_kosong[]" value="1" checked onchange="updateRowStatus(this)"></td>
        <td class="col-status">
            <select name="status_kelengkapan[]" class="form-control" required onchange="handleStatusChange(this)">
                <option value="Lengkap">Lengkap</option>
                <option value="Belum Lengkap">Belum Lengkap</option>
                <option value="Tidak Ada">Tidak Ada</option>
            </select>
        </td>
        <td class="col-tersangka">
            <select id="${tersangkaId}" name="pengisi_tersangka[]" class="form-control" multiple>
                <option value="">Pilih Unit...</option>
            </select>
        </td>
        <td>
            <button type="button" class="btn-icon-only text-danger" onclick="removeDokumenRow(this)" title="Hapus Dokumen">
                <i class="ph ph-trash"></i>
            </button>
        </td>
    `;
    tbody.appendChild(tr);

    // Initial value & Side effects
    if (docId) {
        const select = document.getElementById(uniqueId);
        select.value = docId;
        refreshDokLabel(select); // Init marquee
        await handleDokumenSelect(select); // Fetch units
    }

    // Initialize Searchable Select for Tersangka in this row
    if (typeof initSearchableSelect === 'function') {
        initSearchableSelect(tersangkaId, 'Pilih Unit/Tersangka...');
    }

    // Only apply pagination & re-indexing if we're on the main Analisis page
    if (targetTbodyId === 'tbodyDokumenMasuk') {
        // Auto-jump to last page so the new row is visible
        const totalAfter = tbody.children.length;
        window._dokumenPage = Math.ceil(totalAfter / DOKUMEN_PAGE_SIZE);
        renderDokumenPagination();

        // Re-index row numbers
        reindexDokumenRows(targetTbodyId);
    }

    // Set value BEFORE initializing searchable select
    if (docId) {
        const select = document.getElementById(uniqueId);
        select.value = docId;
    }

    // NOTE: We do NOT use initSearchableSelect for the Jenis Dokumen column inside table rows.
    // The native <select> is more appropriate here (compact, no overflow issues in a narrow table cell).
    // Style it with the compact helper class set in the HTML template.

    // If docId is provided, trigger the side effects (fetch units)
    if (docId) {
        const select = document.getElementById(uniqueId);
        await handleDokumenSelect(select);
    }
}

function updateRowStatus(checkbox) {
    const tr = checkbox.closest('tr');
    if (!tr) return;

    const checkboxes = tr.querySelectorAll('input[type="checkbox"]');
    const statusSelect = tr.querySelector('select[name="status_kelengkapan[]"]');
    if (!statusSelect) return;

    // If status is "Tidak Ada", we don't auto-change it based on checkboxes
    if (statusSelect.value === 'Tidak Ada') return;

    const isAnyUnchecked = Array.from(checkboxes).some(cb => !cb.checked);

    if (isAnyUnchecked) {
        statusSelect.value = 'Belum Lengkap';
    } else {
        statusSelect.value = 'Lengkap';
    }
}
async function handleDokumenSelect(select) {
    const docId = select.value;
    const tr = select.closest('tr');
    const selectTersangka = tr.querySelector('select[name="pengisi_tersangka[]"]');

    // Update the marquee label immediately when a doc is selected
    refreshDokLabel(select);

    if (!docId || !selectTersangka) return;

    try {
        // Optimization: Use pre-fetched window.dataCache.unit if available
        let units = window.dataCache && window.dataCache.unit;
        if (!units || units.length === 0) {
            units = await fetchData('unit.php', true);
        }
        window.unitOptionsMemory = units;

        const response = await fetch(`${API_BASE_URL}/dokumen.php?id=${encodeURIComponent(docId)}`);
        const docData = await response.json();

        // Reset and populate options
        selectTersangka.innerHTML = '<option value="" disabled>Pilih Unit/Tersangka...</option>';

        const hasMapping = docData && Array.isArray(docData.unit_ids) && docData.unit_ids.length > 0;
        const mappedUnitIds = hasMapping ? docData.unit_ids : [];

        // Always show ALL units, but pre-select mapped ones
        const unitsToUse = window.unitOptionsMemory || [];
        unitsToUse.forEach(u => {
            const isMapped = mappedUnitIds.includes(String(u.id));

            let finalValue = u.name;
            let displayText = u.name;

            const isDoctorUnit = u.name.toLowerCase().includes('dokter') || String(u.id).toLowerCase().includes('dokter') || u.id === 'UNT-000';

            // DPJP Integration
            if (isDoctorUnit) {
                const modalId = selectTersangka.closest('.modal-container') ? 'edit_dpjpName' : 'dpjpName';
                const dpjpVal = document.getElementById(modalId)?.value;
                if (dpjpVal) {
                    const opt = document.createElement('option');
                    opt.value = dpjpVal;
                    opt.textContent = `${dpjpVal} (DPJP)`;
                    opt.dataset.isDoctor = 'true';
                    if (mappedUnitIds.includes(String(u.id))) opt.selected = true;
                    selectTersangka.appendChild(opt);
                }

                // Other Involved Doctors Integration
                const modalInvolvedId = selectTersangka.closest('.modal-container') ? 'edit_dokterTerlibat' : 'dokterTerlibat';
                const terlibatSelect = document.getElementById(modalInvolvedId);
                if (terlibatSelect) {
                    Array.from(terlibatSelect.selectedOptions).forEach(docOpt => {
                        const opt = document.createElement('option');
                        opt.value = docOpt.value;
                        opt.textContent = `${docOpt.value} (Terlibat)`;
                        opt.dataset.isDoctor = 'true';
                        // Note: Currently we only pre-select the primary mapping (DPJP)
                        selectTersangka.appendChild(opt);
                    });
                }
            } else {
                const option = document.createElement('option');
                option.value = finalValue;
                option.textContent = displayText;
                if (isMapped) option.selected = true;
                selectTersangka.appendChild(option);
            }
        });

        // (Re)initialize searchable select for this row's tersangka
        initSearchableSelect(selectTersangka.id, 'Pilih Unit/Tersangka...');
        return true;
    } catch (err) {
        console.error("Failed to fetch document units for searchable tersangka", err);
        return false;
    }
}

/**
 * Refreshes the overlay display for the Jenis Dokumen cell.
 * Shows selected text with a running-text (marquee) animation when it overflows.
 */
function refreshDokLabel(selectEl) {
    if (!selectEl) return;
    const displayEl = document.getElementById('disp_' + selectEl.id);
    if (!displayEl) return;
    const zone = displayEl.querySelector('.dok-select-text-zone');
    const textSpan = displayEl.querySelector('.dok-select-text');
    if (!zone || !textSpan) return;

    const selectedOpt = selectEl.options[selectEl.selectedIndex];
    const text = (selectedOpt && !selectedOpt.disabled) ? selectedOpt.text : '';

    textSpan.textContent = text || 'Pilih Dokumen...';
    displayEl.classList.toggle('has-value', !!text);
    displayEl.classList.remove('is-marquee');
    displayEl.style.removeProperty('--marquee-dist');
    displayEl.style.removeProperty('--marquee-dur');

    if (!text) return;

    // Measure after browser renders the new text
    requestAnimationFrame(() => {
        // overflow = how many px the text exceeds the visible zone
        const overflow = textSpan.scrollWidth - zone.clientWidth;
        if (overflow > 2) {
            const speed = 21; // px per second (75% of original 28)
            const dur = Math.max(4, overflow / speed);
            displayEl.style.setProperty('--marquee-dist', `-${overflow}px`);
            displayEl.style.setProperty('--marquee-dur', `${dur}s`);
            displayEl.classList.add('is-marquee');
        }
    });
}

function handleStatusChange(selectElem) {
    const tr = selectElem.closest('tr');
    if (!tr) return;

    const checkboxes = tr.querySelectorAll('input[type="checkbox"]');

    if (selectElem.value === 'Tidak Ada') {
        checkboxes.forEach(cb => {
            cb.checked = false;
            cb.disabled = true;
        });
    } else if (selectElem.value === 'Lengkap') {
        checkboxes.forEach(cb => {
            cb.checked = true;
            cb.disabled = false;
        });
    } else if (selectElem.value === 'Belum Lengkap') {
        checkboxes.forEach(cb => {
            cb.disabled = false;
            // If it was "Tidak Ada" before, we might want to uncheck all as a fresh start for "Belum Lengkap"
            // But if it's just a manual change, we keep current states.
        });

        // Ensure at least one is unchecked if manually set to Belum Lengkap? 
        // No, let user decide. But we trigger a re-sync:
        const isAllChecked = Array.from(checkboxes).every(cb => cb.checked);
        if (isAllChecked) {
            // Force at least one to be unchecked or just leave it?
            // Usually if user sets to "Belum Lengkap", they intend to uncheck something.
        }
    }
}

/**
 * Re-indexes row numbers in a table body and optionally refreshes running-text labels.
 */
window.reindexDokumenRows = function (tbodyId = 'tbodyDokumenMasuk') {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    Array.from(tbody.children).forEach((row, index) => {
        const numCell = row.querySelector('.row-number');
        if (numCell) numCell.textContent = index + 1;
    });
};

function removeDokumenRow(btn) {
    const tr = btn.closest('tr');
    const tbody = tr.parentNode;
    const targetTbodyId = tbody.id;
    tr.remove();

    // Re-index row numbers
    window.reindexDokumenRows(targetTbodyId);

    // If it's the main table, update pagination
    if (targetTbodyId === 'tbodyDokumenMasuk') {
        // If current page is now empty (e.g. deleted the only row on last page), go back one page
        const total      = tbody.children.length;
        const totalPages = Math.max(1, Math.ceil(total / DOKUMEN_PAGE_SIZE));
        if (window._dokumenPage > totalPages) window._dokumenPage = totalPages;
        renderDokumenPagination();
    }
}

function resetFormKunjungan() {
    if (confirm('Semua isian akan dihapus, Anda yakin?')) {
        const form = document.getElementById('formKunjungan');
        if (form) form.reset();
        const tbody = document.getElementById('tbodyDokumenMasuk');
        if (tbody) tbody.innerHTML = '';
        initMasterKunjungan();
    }
}

/**
 * Navigation & Wizard Logic for master-kunjungan.html
 */

function openKunjunganModal() {
        const container = document.getElementById('kunjunganWizardContainer');
        if (container) {
            container.style.display = 'block';
            // Scroll to form to make it obvious
            container.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

function resetFormKunjunganAndHide() {
    if (confirm('Batalkan pengisian data kunjungan? Semua isian akan hilang.')) {
        const formHeader = document.getElementById('formKunjunganData');
        if (formHeader) formHeader.reset();

        const tbody = document.getElementById('tbodyDokumenMasuk');
        if (tbody) tbody.innerHTML = '';

        const container = document.getElementById('kunjunganWizardContainer');
        if (container) container.style.display = 'none';

        // Reset to step 1
        goToStep1();
    }
}

function goToStep1() {
    const track = document.getElementById('wizardTrack');
    if (track) track.style.transform = 'translateX(0)';

    const alert = document.getElementById('kunjunganActiveAlert');
    if (alert) alert.style.setProperty('display', 'none', 'important');
}

    function handleKunjunganHeaderSubmit(event) {
        if (event) event.preventDefault();

        // --- Validation: highlight empty required fields ---
        const formStep1 = document.getElementById('formKunjunganData');
        const requiredFields = formStep1.querySelectorAll('[required]');
        let isValid = true;

        requiredFields.forEach(field => {
            // Remove previous error state first
            field.classList.remove('is-invalid');
            const existingMsg = field.parentNode.querySelector('.field-error-msg');
            if (existingMsg) existingMsg.classList.remove('visible');

            const val = field.value?.trim();
            if (!val) {
                isValid = false;
                field.classList.add('is-invalid');

                // Show or create error message
                let errMsg = field.parentNode.querySelector('.field-error-msg');
                if (!errMsg) {
                    errMsg = document.createElement('span');
                    errMsg.className = 'field-error-msg';
                    errMsg.textContent = 'Kolom ini wajib diisi';
                    field.parentNode.appendChild(errMsg);
                }
                errMsg.classList.add('visible');

                // Auto-remove error state when user starts filling
                field.addEventListener('input', function onInput() {
                    if (field.value?.trim()) {
                        field.classList.remove('is-invalid');
                        errMsg.classList.remove('visible');
                        field.removeEventListener('input', onInput);
                        field.removeEventListener('change', onInput);
                    }
                });
                field.addEventListener('change', function onChange() {
                    if (field.value?.trim()) {
                        field.classList.remove('is-invalid');
                        errMsg.classList.remove('visible');
                        field.removeEventListener('input', onChange);
                        field.removeEventListener('change', onChange);
                    }
                });
            }
        });

        if (!isValid) {
            // Scroll to first invalid field
            const firstInvalid = formStep1.querySelector('.is-invalid');
            if (firstInvalid) {
                firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        const pasId = document.getElementById('pasienId').value;
        const dpjp = document.getElementById('dpjpName').value;
        const ruangan = document.getElementById('ruanganId').value;

        if (!pasId || !dpjp || !ruangan) return;

        // Update summary labels in Step 2
        const pasName = document.getElementById('pasienName').value;
        const lblPasien = document.getElementById('lblKunjunganPasien');
        const lblRm = document.getElementById('lblKunjunganRm');
        if (lblPasien) lblPasien.textContent = pasName;
        if (lblRm) lblRm.textContent = pasId;

        // Show active visit alert
        const kunjAlert = document.getElementById('kunjunganActiveAlert');
        if (kunjAlert) kunjAlert.style.setProperty('display', 'flex', 'important');

        // Sync doctor names to tersangka selects
        syncAllDokterToTersangka();

        // Slide to Step 2
        const track = document.getElementById('wizardTrack');
        if (track) track.style.transform = 'translateX(-50%)';
    }


    function submitDokumenOnly() {
        // This is called from the final 'Simpan Transaksi' button in Step 2
        processKunjunganSubmission();
    }

    async function submitKunjungan(event) {
        if (event) event.preventDefault();
        processKunjunganSubmission();
    }

    async function processKunjunganSubmission() {
        const idInput = document.getElementById('pasienId').value;
        if (!idInput) {
            showToast('Silakan cari dan pilih Pasien terlebih dahulu!', 'error');
            return;
        }

        const tbody = document.getElementById('tbodyDokumenMasuk');
        if (!tbody || tbody.children.length === 0) {
            showToast('Minimal harus ada 1 dokumen yang dicatat!', 'error');
            if (document.getElementById('dokumenWarning')) {
                document.getElementById('dokumenWarning').style.display = 'block';
            }
            return;
        }

        const formHeader = document.getElementById('formKunjunganData');
        const formData = new FormData(formHeader);

        const headerObj = {
            pasien_id: formData.get('pasien_id'),
            tgl_masuk: formData.get('tgl_masuk'),
            tgl_keluar: formData.get('tgl_keluar'),
            tgl_terima_rm: formData.get('tgl_terima_rm'),
            ruangan_id: formData.get('ruangan_id'),
            dpjp_name: formData.get('dpjp_name'),
            dokter_terlibat: formData.getAll('dokter_terlibat[]'),
            status_kasus: formData.getAll('status_kasus[]'),
            keterangan: document.getElementById('keteranganRM')?.value || formData.get('keterangan') || '',
            petugas_rm: sessionStorage.getItem('user_name') || 'Petugas Anonim'
        };

        const detailsArray = [];
        const rows = Array.from(tbody.children);

        rows.forEach(row => {
            const tersangkaSelect = row.querySelector('[name="pengisi_tersangka[]"]');
            let tersangkaValue = "";

            if (tersangkaSelect) {
                if (tersangkaSelect.multiple) {
                    tersangkaValue = Array.from(tersangkaSelect.selectedOptions).map(o => o.value).join(', ');
                } else {
                    tersangkaValue = tersangkaSelect.value;
                }
            }

            detailsArray.push({
                dokumen_id: row.querySelector('[name="dokumen_id[]"]').value,
                status_kelengkapan: row.querySelector('[name="status_kelengkapan[]"]').value,
                pengisi_tersangka: tersangkaValue,
                cek_identitas: row.querySelector('[name="cek_idt[]"]')?.checked ? 1 : 0,
                cek_waktu: row.querySelector('[name="cek_waktu[]"]')?.checked ? 1 : 0,
                cek_nama: row.querySelector('[name="cek_nama[]"]')?.checked ? 1 : 0,
                cek_ttd_dokter: row.querySelector('[name="cek_tdok[]"]')?.checked ? 1 : 0,
                cek_ttd_perawat: row.querySelector('[name="cek_tper[]"]')?.checked ? 1 : 0,
                cek_ttd_pasien: row.querySelector('[name="cek_tpas[]"]')?.checked ? 1 : 0,
                cek_terbaca: row.querySelector('[name="cek_terbaca[]"]')?.checked ? 1 : 0,
                cek_singkatan: row.querySelector('[name="cek_singkatan[]"]')?.checked ? 1 : 0,
                cek_koreksi: row.querySelector('[name="cek_koreksi[]"]')?.checked ? 1 : 0,
                cek_bagian_kosong: row.querySelector('[name="cek_bagian_kosong[]"]')?.checked ? 1 : 0
            });
        });

        const payload = { header: headerObj, detail: detailsArray };

        try {
            const response = await fetch(`${API_BASE_URL}/kunjungan.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) throw new Error('Gagal menyimpan ke server');
            const resData = await response.json();

            // Success feedback
            // Land on Resume Analisis (not the Dashboard) after the reload that clears the form state.
            if (typeof Swal !== 'undefined') {
                Swal.fire({
                    title: 'Berhasil!',
                    text: `Transaksi berhasil disimpan (ID: ${resData.kunjungan_id})`,
                    icon: 'success',
                    confirmButtonText: 'OK'
                }).then(() => {
                    sessionStorage.setItem('postSubmitRedirectTarget', 'view-resume-analisis');
                    location.reload(); // Simple refresh to clear state
                });
            } else {
                alert(`Berhasil menyimpan Transaksi: ${resData.kunjungan_id}`);
                sessionStorage.setItem('postSubmitRedirectTarget', 'view-resume-analisis');
                location.reload();
            }

        } catch (err) {
            console.error('Submit error:', err);
            showToast('Terjadi kesalahan sistem saat menyimpan data', 'error');
        }
    }

    /**
     * KLPCM REPORT LOGIC
     */
    // ── KLPCM Tab Switcher ────────────────────────────────────────────────
    function switchKlpcmTab(tab, btn) {
        // Hide all panels using inline style (Bootstrap not loaded in this project)
        document.querySelectorAll('.klpcm-panel').forEach(p => p.style.display = 'none');
        document.querySelectorAll('.klpcm-tab').forEach(b => b.classList.remove('active'));

        // Show target panel
        const targetPanel = document.getElementById('panel-' + tab);
        if (targetPanel) targetPanel.style.display = 'block';
        if (btn) btn.classList.add('active');

        // Resize chart so it renders correctly after becoming visible
        const canvasId = { unit: 'chartUnit', dokter: 'chartDokter', ksm: 'chartKSM' }[tab];
        const chart = window._klpcmCharts?.[canvasId];
        if (chart) chart.resize();
    }

    // ── KLPCM Report Loader ───────────────────────────────────────────────
    async function initLaporanKLPCM() {
        // Fallback if Chart.js is missing (e.g. cached index.html)
        if (typeof Chart === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
            script.onload = () => initLaporanKLPCM();
            document.head.appendChild(script);
            return;
        }

        const tbodyUnit   = document.getElementById('tbodyKLPCMUnit');
        const tbodyDokter = document.getElementById('tbodyKLPCMDokter');
        const tbodyKSM    = document.getElementById('tbodyKLPCMKSM');
        if (!tbodyUnit || !tbodyDokter || !tbodyKSM) return;

        const monthSelect = document.getElementById('filterKlpcmMonth');
        const yearSelect  = document.getElementById('filterKlpcmYear');

        if (monthSelect && !monthSelect.dataset.initialized) {
            const d = new Date();
            monthSelect.value = d.getMonth() + 1;
            yearSelect.value  = d.getFullYear();
            monthSelect.dataset.initialized = 'true';
        }

        const month = monthSelect?.value || (new Date().getMonth() + 1);
        const year  = yearSelect?.value  || new Date().getFullYear();

        tbodyUnit.innerHTML = '<tr><td colspan="4" class="text-center py-5"><i class="ph ph-spinner ph-spin me-2"></i> Memuat data...</td></tr>';

        try {
            const res    = await fetch(`${API_BASE_URL}/klpcm.php?month=${month}&year=${year}`);
            const result = await res.json();

            if (result.status !== 'success') throw new Error(result.message);

            const { summary, unit, dokter, ksm } = result.data;
            window._klpcmDataRaw = result.data; // Store full raw data for export
            window._klpcmDokterRaw = dokter; // Store raw data for KSM filtering

            // Populate KSM Filter for Dokter tab
            const filterKsm = document.getElementById('filterKsmDokter');
            if (filterKsm) {
                const currentSelection = filterKsm.value;
                filterKsm.innerHTML = '<option value="">Semua KSM</option>';
                const uniqueKSMs = [...new Set(dokter.map(d => d.ksm).filter(Boolean))].sort();
                uniqueKSMs.forEach(k => {
                    const opt = document.createElement('option');
                    opt.value = k; opt.textContent = k;
                    if (k === currentSelection) opt.selected = true;
                    filterKsm.appendChild(opt);
                });
            }

            // ── Summary Stats
            let totalIncomplete = summary ? parseInt(summary.total_incomplete) : 0;
            let totalDocs       = summary ? parseInt(summary.total_docs) : 0;
            let bestName = '-', lowestRate = 101;
            
            [...unit].forEach(u => {
                const rate = u.total > 0 ? (u.incomplete / u.total) * 100 : 100;
                if (rate < lowestRate) { lowestRate = rate; bestName = u.name; }
            });
            
            const el = id => document.getElementById(id);
            if (el('statTotalIncomplete')) el('statTotalIncomplete').textContent = totalIncomplete;
            if (el('statBestUnit'))        el('statBestUnit').textContent        = bestName;
            if (el('statAvgIncomplete'))   el('statAvgIncomplete').textContent   = (totalDocs > 0 ? ((totalIncomplete / totalDocs) * 100).toFixed(1) : 0) + '%';

            // ── Render each tab
            renderKLPCMTable(tbodyUnit,   unit,   'countUnit',   'Unit',   'chartUnit');
            window.filterDokterByKSM(); // This handles rendering the Dokter table
            renderKLPCMTable(tbodyKSM,    ksm,    'countKSM',    'KSM',    'chartKSM');

            // Force default tab (Unit Penunjang)
            switchKlpcmTab('unit', document.querySelector('.klpcm-tab[data-tab="unit"]'));

        } catch (err) {
            console.error('KLPCM Load Error:', err);
            [tbodyUnit, tbodyDokter, tbodyKSM].forEach(tb => {
                tb.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-4">Gagal memuat data dari server</td></tr>';
            });
        }
    }

    // ── Stacked Column Chart Helper ───────────────────────────────────────
    window._klpcmCharts = window._klpcmCharts || {};

    function renderKLPCMChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;

        // Destroy previous instance
        if (window._klpcmCharts[canvasId]) {
            window._klpcmCharts[canvasId].destroy();
        }

        const labels     = data.map(d => d.name);
        const incomplete = data.map(d => parseInt(d.incomplete));
        const complete   = data.map(d => Math.max(0, parseInt(d.total) - parseInt(d.incomplete)));
        
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const textColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? '#334155' : '#f1f5f9';

        window._klpcmCharts[canvasId] = new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Tidak Lengkap',
                        data: incomplete,
                        backgroundColor: 'rgba(244, 63, 94, 0.85)',
                        borderRadius: { topLeft: 4, topRight: 4 },
                        borderSkipped: false,
                        stack: 'stack'
                    },
                    {
                        label: 'Lengkap',
                        data: complete,
                        backgroundColor: 'rgba(16, 185, 129, 0.75)',
                        borderRadius: { topLeft: 4, topRight: 4 },
                        borderSkipped: false,
                        stack: 'stack'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'top',
                        align: 'end',
                        labels: {
                            color: isDark ? '#cbd5e1' : '#475569',
                            font: { size: 13, weight: '600' },
                            boxWidth: 14,
                            boxHeight: 14,
                            padding: 20,
                            usePointStyle: true,
                            pointStyle: 'rectRounded'
                        }
                    },
                    tooltip: {
                        titleFont: { size: 13 },
                        bodyFont: { size: 13 },
                        footerFont: { size: 12, style: 'italic' },
                        padding: 10,
                        callbacks: {
                            footer: items => {
                                const total = items.reduce((s, i) => s + i.raw, 0);
                                // items[0] is incomplete, items[1] is complete (if hovered on the stack)
                                // We'll just calculate based on the Complete dataset which is index 1
                                const completeVal = items[0].datasetIndex === 1 ? items[0].raw : (total - items[0].raw);
                                const pct = total > 0 ? ((completeVal / total) * 100).toFixed(1) : 0;
                                return `Persentase Pengerjaan: ${pct}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        grid: { display: false },
                        ticks: { font: { size: 13 }, color: textColor }
                    },
                    y: {
                        stacked: true,
                        beginAtZero: true,
                        grid: { color: gridColor },
                        ticks: { font: { size: 13 }, color: textColor }
                    }
                }
            }
        });
    }

    // ── Table Renderer ────────────────────────────────────────────────────
    function renderKLPCMTable(tbody, data, badgeId, label, chartId) {
        const detailType = { 'Unit': 'unit', 'Dokter': 'dokter', 'KSM': 'ksm' }[label] || 'unit';
        tbody.innerHTML = '';
        if (badgeId) {
            const badge = document.getElementById(badgeId);
            if (badge) badge.textContent = `${data.length} ${label}`;
        }

        if (data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-5">Belum ada data ketidaklengkapan di periode ini</td></tr>`;
            renderKLPCMChart(chartId, []);
            return;
        }

        renderKLPCMChart(chartId, data);

        data.forEach((item, index) => {
            const complete = Math.max(0, parseInt(item.total) - parseInt(item.incomplete));
            const pct = item.total > 0 ? ((complete / item.total) * 100).toFixed(1) : 0;
            let barColor = '#e11d48'; // danger
            if (pct >= 50) barColor = '#f59e0b'; // warning
            if (pct >= 80) barColor = '#10b981'; // success

            tbody.innerHTML += `
                <tr>
                    <td class="text-center text-muted">${index + 1}</td>
                    <td class="fw-semibold text-dark">${item.name}</td>
                    <td class="text-center fw-bold text-dark">${item.total}</td>
                    <td class="text-center fw-bold text-success">${complete}</td>
                    <td class="text-center">
                        <span style="display:inline-block; padding:3px 12px; border-radius:999px; font-size:11px; font-weight:700;
                            background:${item.incomplete > 0 ? 'rgba(244,63,94,0.1)' : '#f1f5f9'};
                            color:${item.incomplete > 0 ? '#e11d48' : '#94a3b8'}">
                            ${item.incomplete} dok
                        </span>
                    </td>
                    <td class="text-center">
                        <div style="display:flex; align-items:center; justify-content:center; gap:10px;">
                            <div style="width: 100%; max-width: 150px; height:7px; border-radius:10px; background:#f1f5f9; overflow:hidden;">
                                <div style="width:${pct}%; height:100%; border-radius:10px; background-color:${barColor}; transition:width .4s;"></div>
                            </div>
                            <span style="font-size:12px; font-weight:700; width:42px; text-align:right;">${pct}%</span>
                        </div>
                    </td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-light border shadow-sm" onclick="showKlpcmDetail('${item.name.replace(/'/g, "\\'")}', '${detailType}')" title="Lihat Detail" style="border-radius: 6px;">
                            <i class="ph ph-eye text-primary"></i>
                        </button>
                    </td>
                </tr>`;
        });
    }

    // ── KLPCM Detail Modal ─────────────────────────────────────────────────
    // Lists the individual documents behind a unit/dokter/KSM's "Tidak Lengkap" count.
    // 'Belum Lengkap' and 'Tidak Ada' are both surfaced as a single red "Belum Lengkap" note.
    window.showKlpcmDetail = async function(name, type) {
        const monthSelect = document.getElementById('filterKlpcmMonth');
        const yearSelect = document.getElementById('filterKlpcmYear');
        const month = monthSelect?.value || (new Date().getMonth() + 1);
        const year = yearSelect?.value || new Date().getFullYear();

        if (typeof Swal === 'undefined') return;

        Swal.fire({
            title: `Detail: ${name}`,
            html: '<div class="text-center py-4"><i class="ph ph-spinner ph-spin" style="font-size:1.5rem;"></i></div>',
            width: 650,
            showCloseButton: true,
            confirmButtonText: 'Tutup'
        });

        try {
            const res = await fetch(`${API_BASE_URL}/klpcm_detail.php?month=${month}&year=${year}&type=${type}&name=${encodeURIComponent(name)}`);
            const result = await res.json();
            if (result.status !== 'success') throw new Error(result.message || 'Gagal memuat detail');

            const rows = result.data;
            let html;
            if (rows.length === 0) {
                html = `<p class="text-muted py-3">Tidak ada dokumen belum lengkap untuk <strong>${name}</strong> pada periode ini.</p>`;
            } else {
                html = `
                    <div style="max-height: 400px; overflow-y: auto; text-align:left;">
                    <table class="data-table" style="width:100%; font-size:0.85rem;">
                        <thead><tr><th>Tgl Keluar</th><th>Pasien</th><th>Dokumen</th><th>Status</th></tr></thead>
                        <tbody>
                        ${rows.map(r => `
                            <tr>
                                <td>${new Date(r.tgl_keluar).toLocaleDateString('id-ID')}</td>
                                <td>${r.pasien_name}</td>
                                <td>${r.dokumen_name}</td>
                                <td><span style="display:inline-block; padding:2px 10px; border-radius:999px; font-size:11px; font-weight:700; background:rgba(244,63,94,0.1); color:#e11d48;">Belum Lengkap</span></td>
                            </tr>
                        `).join('')}
                        </tbody>
                    </table>
                    </div>
                `;
            }

            Swal.update({ html });
        } catch (err) {
            console.error('KLPCM detail load error:', err);
            Swal.update({ html: `<p class="text-danger py-3">Gagal memuat detail: ${err.message}</p>` });
        }
    };

    // ── Global Filter Logic for Dokter KSM ────────────────────────────────
    window.filterDokterByKSM = function() {
        const tbodyDokter = document.getElementById('tbodyKLPCMDokter');
        const filterKsm = document.getElementById('filterKsmDokter');
        if (!tbodyDokter || !window._klpcmDokterRaw) return;

        let filteredData = window._klpcmDokterRaw;
        if (filterKsm && filterKsm.value) {
            filteredData = window._klpcmDokterRaw.filter(d => d.ksm === filterKsm.value);
        }

        renderKLPCMTable(tbodyDokter, filteredData, 'countDokter', 'Dokter', 'chartDokter');
    };

    // ── Export to Excel ───────────────────────────────────────────────────
    window.exportKLPCMToExcel = function() {
        if (!window._klpcmDataRaw || typeof XLSX === 'undefined') {
            Swal.fire('Info', 'Data belum siap atau library tidak termuat.', 'info');
            return;
        }

        const dataRaw = window._klpcmDataRaw;
        const monthSelect = document.getElementById('filterKlpcmMonth');
        const yearSelect = document.getElementById('filterKlpcmYear');
        const monthName = monthSelect && monthSelect.options[monthSelect.selectedIndex] ? monthSelect.options[monthSelect.selectedIndex].text : '';
        const yearStr = yearSelect ? yearSelect.value : '';
        const filename = `Laporan_KLPCM_${monthName}_${yearStr}.xlsx`;

        // Helper to format data for Excel
        const formatData = (dataArray, nameLabel) => {
            return dataArray.map((d, index) => {
                const total = parseInt(d.total) || 0;
                const incomplete = parseInt(d.incomplete) || 0;
                const complete = Math.max(0, total - incomplete);
                const pct = total > 0 ? ((complete / total) * 100).toFixed(1) : 0;
                
                return {
                    'No': index + 1,
                    [nameLabel]: d.name,
                    'Total Keseluruhan': total,
                    'Di Lengkapi': complete,
                    'Tidak Lengkap': incomplete,
                    'Persentase Pengerjaan (%)': parseFloat(pct)
                };
            });
        };

        const wb = XLSX.utils.book_new();

        // 1. Unit Penunjang Sheet
        if (dataRaw.unit && dataRaw.unit.length > 0) {
            const wsUnit = XLSX.utils.json_to_sheet(formatData(dataRaw.unit, 'Nama Unit / Bagian'));
            XLSX.utils.book_append_sheet(wb, wsUnit, "Unit Penunjang");
        }

        // 2. Dokter Sheet (We should use filteredData if a filter is active, otherwise raw)
        const filterKsm = document.getElementById('filterKsmDokter');
        let dokterData = [...(dataRaw.dokter || [])]; // Clone to avoid modifying raw data
        
        // Always sort by KSM first, then by Name
        dokterData.sort((a, b) => {
            const ksmA = (a.ksm || '').toUpperCase();
            const ksmB = (b.ksm || '').toUpperCase();
            if (ksmA < ksmB) return -1;
            if (ksmA > ksmB) return 1;
            
            const nameA = (a.name || '').toUpperCase();
            const nameB = (b.name || '').toUpperCase();
            if (nameA < nameB) return -1;
            if (nameA > nameB) return 1;
            return 0;
        });

        if (filterKsm && filterKsm.value) {
            dokterData = dokterData.filter(d => d.ksm === filterKsm.value);
        }

        if (dokterData.length > 0) {
            // Specialized format for Dokter to include KSM column
            const formattedDokter = dokterData.map((d, index) => {
                const total = parseInt(d.total) || 0;
                const incomplete = parseInt(d.incomplete) || 0;
                const complete = Math.max(0, total - incomplete);
                const pct = total > 0 ? ((complete / total) * 100).toFixed(1) : 0;
                
                return {
                    'No': index + 1,
                    'Nama KSM': d.ksm || '-',
                    'Nama Dokter': d.name,
                    'Total Keseluruhan': total,
                    'Di Lengkapi': complete,
                    'Tidak Lengkap': incomplete,
                    'Persentase Pengerjaan (%)': parseFloat(pct)
                };
            });
            const wsDokter = XLSX.utils.json_to_sheet(formattedDokter);
            XLSX.utils.book_append_sheet(wb, wsDokter, "Per Dokter");
        }

        // 3. KSM Sheet
        if (dataRaw.ksm && dataRaw.ksm.length > 0) {
            const wsKsm = XLSX.utils.json_to_sheet(formatData(dataRaw.ksm, 'Spesialisasi / KSM'));
            XLSX.utils.book_append_sheet(wb, wsKsm, "KSM");
        }

        // Add a Summary Sheet
        if (dataRaw.summary) {
            const summaryData = [{
                'Periode': `${monthName} ${yearStr}`,
                'Total Dokumen Tersedia': dataRaw.summary.total_docs || 0,
                'Total Tidak Lengkap': dataRaw.summary.total_incomplete || 0,
                'Rata-rata Ketidaklengkapan (%)': dataRaw.summary.total_docs > 0 ? ((parseInt(dataRaw.summary.total_incomplete) / parseInt(dataRaw.summary.total_docs)) * 100).toFixed(1) : 0
            }];
            const wsSummary = XLSX.utils.json_to_sheet(summaryData);
            XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");
        }

        // Download file
        XLSX.writeFile(wb, filename);
    };
