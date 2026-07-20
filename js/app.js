const API_BASE_URL = 'api';

// Shared Global Memory & Cache
window.dataCache = {
    unit: null,
    dokter: null,
    dokumen: null,
    ruangan: null,
    lastUpdate: {}
};
window.unitOptionsMemory = [];
window.dokumenOptionsMemory = "";

document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
    setupNavigation();
    initTheme();
});

window.fetchData = async function (endpoint, useCache = false) {
    // 1. If caching is requested, check if we have data and it's less than 5 minutes old
    const cacheKey = endpoint.split('?')[0].replace('.php', '');
    const now = Date.now();
    if (useCache && window.dataCache[cacheKey] && (now - (window.dataCache.lastUpdate[cacheKey] || 0) < 300000)) {
        return window.dataCache[cacheKey];
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`);
        if (!response.ok) {
            let errorMsg = `HTTP Error: ${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.detail || errorData.error || errorMsg;
            } catch (e) { }
            throw new Error(errorMsg);
        }

        const data = await response.json();

        // 2. Update cache if this is a master data endpoint
        if (window.dataCache.hasOwnProperty(cacheKey)) {
            window.dataCache[cacheKey] = data;
            window.dataCache.lastUpdate[cacheKey] = now;
        }

        return data;
    } catch (error) {
        console.error(`Fetch error [${endpoint}]:`, error);
        throw error;
    }
}

window.initDashboard = function () {
    if (typeof renderDashboardCharts === 'function') renderDashboardCharts();
    // 1. Set default dates (Satu bulan sebelumnya / Last 30 days)
    const now = new Date();
    
    // Helper to format date in local timezone YYYY-MM-DD
    const formatDate = (d) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const startInput = document.getElementById('filterStartDate');
    const endInput = document.getElementById('filterEndDate');

    if (startInput && endInput) {
        startInput.value = formatDate(thirtyDaysAgo);
        endInput.value = formatDate(now);

        // Add listeners for auto-refresh
        startInput.addEventListener('change', updateDashboardData);
        endInput.addEventListener('change', updateDashboardData);
    }

    // Initialize Sort/Filter State
    window.currentSortBy = 'priority';
    window.currentSortOrder = 'ASC';

    const searchInput = document.getElementById('filterSearch');
    const statusSelect = document.getElementById('filterStatus');

    if (searchInput) {
        // debounce search slightly
        let timeout = null;
        searchInput.addEventListener('input', () => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                window.currentKunjunganPage = 1; // Reset to page 1
                updateDashboardData();
            }, 400);
        });
    }

    if (statusSelect) {
        statusSelect.addEventListener('change', () => {
            window.currentKunjunganPage = 1;
            updateDashboardData();
        });
    }

    // Sort headers
    document.querySelectorAll('th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const sortKey = th.getAttribute('data-sort');
            if (window.currentSortBy === sortKey) {
                // Toggle order
                window.currentSortOrder = window.currentSortOrder === 'ASC' ? 'DESC' : 'ASC';
            } else {
                window.currentSortBy = sortKey;
                window.currentSortOrder = 'ASC';
            }

            // Update UI Icons
            document.querySelectorAll('th.sortable .sort-icon').forEach(icon => {
                icon.className = 'ph ph-arrows-down-up ms-1 text-muted sort-icon';
            });
            const icon = th.querySelector('.sort-icon');
            if (icon) {
                icon.className = window.currentSortOrder === 'ASC' ? 'ph ph-sort-ascending ms-1 text-primary sort-icon' : 'ph ph-sort-descending ms-1 text-primary sort-icon';
            }

            updateDashboardData();
        });
    });

    // 2. Pre-fetch Master Data (Silent background loading)
    prefetchMasterData();

    // 3. Initial Dashboard Data Fetch
    updateDashboardData();

    // 4. Modal listeners
    setupModalListeners();

    // 5. Setup SPA Navigation
    setupNavigation();

    // 6. Initialize Theme
    initTheme();

    // 7. If we just reloaded after saving a Kunjungan Analisis, jump straight
    // to the requested view instead of landing on the default Dashboard.
    const postSubmitTarget = sessionStorage.getItem('postSubmitRedirectTarget');
    if (postSubmitTarget) {
        sessionStorage.removeItem('postSubmitRedirectTarget');
        const link = document.querySelector(`.sidebar-nav .nav-link[data-target="${postSubmitTarget}"]`);
        if (link) link.click();
    }
}

async function prefetchMasterData() {
    const endpoints = ['unit.php', 'dokter.php', 'dokumen.php', 'ruangan.php'];
    // Fetch in parallel
    Promise.all(endpoints.map(ep => fetchData(ep))).then(results => {
        console.log('[DATA] Master data pre-fetched successfully');
        // Pre-fill memory for selects
        const docs = results[2];
        if (Array.isArray(docs)) {
            window.dokumenOptionsMemory = docs.map(d => `<option value="${d.id}">${d.id} - ${d.name}</option>`).join('');
        }
    }).catch(err => {
        console.warn('[DATA] Failed to pre-fetch some master data', err);
    });
}

window.initPengaturan = async function() {
    try {
        const response = await fetch('api/users.php');
        if (response.ok) {
            const result = await response.json();
            if (result.status === 'success') {
                const tbody = document.getElementById('tbodyUsers');
                if (tbody) {
                    tbody.innerHTML = result.data.map(user => `
                        <tr>
                            <td>${user.name}</td>
                            <td>${user.username}</td>
                            <td>${user.jabatan || '-'}</td>
                            <td><span class="badge ${user.type === 'admin' ? 'badge-primary' : (user.type === 'Developer' ? 'badge-warning' : 'badge-success')}">${user.type}</span></td>
                            <td>${user.created_at || '-'}</td>
                            <td>
                                <button class="btn-icon-only" title="Edit"
                                    onclick='editUserAccount(${user.id}, ${JSON.stringify(user.name)}, ${JSON.stringify(user.jabatan || "")}, ${JSON.stringify(user.type)})'>
                                    <i class="ph ph-pencil-simple"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('');
                }
            }
        }
    } catch (error) {
        console.error('Failed to load users', error);
    }

    // Load Kepala Rekam Medis settings for the print signature configuration
    try {
        const res = await fetch('api/settings.php');
        const result = await res.json();
        if (result.status === 'success') {
            const nameInput = document.getElementById('settingKepalaRmName');
            const jabatanInput = document.getElementById('settingKepalaRmJabatan');
            if (nameInput) nameInput.value = result.data.kepala_rm_name || '';
            if (jabatanInput) jabatanInput.value = result.data.kepala_rm_jabatan || 'Kepala Rekam Medis';
        }
    } catch (error) {
        console.error('Failed to load app settings', error);
    }
}

window.submitNewUser = async function(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Menyimpan...';
    btn.disabled = true;

    try {
        const data = {
            name: document.getElementById('newUserName').value,
            username: document.getElementById('newUserUsername').value,
            password: document.getElementById('newUserPassword').value,
            jabatan: document.getElementById('newUserJabatan').value,
            type: document.getElementById('newUserType').value
        };

        const res = await fetch('api/users.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await res.json();
        if (res.ok && result.status === 'success') {
            alert('User berhasil dibuat!');
            document.getElementById('formAddUser').reset();
            document.getElementById('formUserContainer').style.display = 'none';
            initPengaturan(); // Refresh table
        } else {
            alert('Gagal: ' + (result.message || 'Error tidak diketahui'));
        }
    } catch (error) {
        alert('Terjadi kesalahan jaringan.');
        console.error(error);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

window.editUserAccount = async function(id, currentName, currentJabatan, currentType) {
    if (typeof Swal === 'undefined') return;

    const { value: formValues } = await Swal.fire({
        title: 'Edit Pengguna',
        html: `
            <div style="text-align:left;">
                <label style="font-size:0.8rem; font-weight:600;">Nama Lengkap</label>
                <input id="swalEditName" class="swal2-input" value="${currentName.replace(/"/g, '&quot;')}" style="margin:4px 0 12px;">
                <label style="font-size:0.8rem; font-weight:600;">Jabatan</label>
                <input id="swalEditJabatan" class="swal2-input" value="${currentJabatan.replace(/"/g, '&quot;')}" style="margin:4px 0 12px;" placeholder="mis. Kepala Instalasi Rekam Medis">
                <label style="font-size:0.8rem; font-weight:600;">Tipe Akses</label>
                <select id="swalEditType" class="swal2-select" style="margin:4px 0 12px; width:100%;">
                    <option value="petugas" ${currentType === 'petugas' ? 'selected' : ''}>Petugas</option>
                    <option value="admin" ${currentType === 'admin' ? 'selected' : ''}>Admin</option>
                    <option value="Developer" ${currentType === 'Developer' ? 'selected' : ''}>Developer</option>
                </select>
                <label style="font-size:0.8rem; font-weight:600;">Password Baru (kosongkan jika tidak diubah)</label>
                <input id="swalEditPassword" type="password" class="swal2-input" style="margin:4px 0;">
            </div>
        `,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Simpan',
        cancelButtonText: 'Batal',
        preConfirm: () => ({
            name: document.getElementById('swalEditName').value,
            jabatan: document.getElementById('swalEditJabatan').value,
            type: document.getElementById('swalEditType').value,
            password: document.getElementById('swalEditPassword').value
        })
    });

    if (!formValues) return;

    try {
        const res = await fetch('api/users.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, ...formValues })
        });
        const result = await res.json();
        if (res.ok && result.status === 'success') {
            initPengaturan();
        } else {
            Swal.fire('Gagal', result.message || 'Terjadi kesalahan', 'error');
        }
    } catch (error) {
        console.error(error);
        Swal.fire('Gagal', 'Kesalahan jaringan', 'error');
    }
}

window.saveKepalaRmSetting = async function() {
    const name = document.getElementById('settingKepalaRmName')?.value || '';
    const jabatan = document.getElementById('settingKepalaRmJabatan')?.value || 'Kepala Rekam Medis';

    try {
        const res = await fetch('api/settings.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kepala_rm_name: name, kepala_rm_jabatan: jabatan })
        });
        const result = await res.json();
        if (res.ok && result.status === 'success') {
            if (typeof showToast === 'function') showToast('Pengaturan berhasil disimpan', 'success');
            else alert('Pengaturan berhasil disimpan');
        } else {
            alert('Gagal: ' + (result.message || 'Error tidak diketahui'));
        }
    } catch (error) {
        console.error(error);
        alert('Terjadi kesalahan jaringan.');
    }
}


window.updateDashboardData = async function () {
    const startInput = document.getElementById('filterStartDate');
    const endInput = document.getElementById('filterEndDate');

    if (!startInput || !endInput) return;

    try {
        // Assume global window.currentKunjunganPage is set elsewhere or defaults to 1
        const page = window.currentKunjunganPage || 1;
        const limit = 10;

        const searchInput = document.getElementById('filterSearch');
        const statusSelect = document.getElementById('filterStatus');
        const search = searchInput ? encodeURIComponent(searchInput.value) : '';
        const status = statusSelect ? encodeURIComponent(statusSelect.value) : '';
        const sortBy = window.currentSortBy || 'created_at';
        const sortOrder = window.currentSortOrder || 'DESC';

        const url = `kunjungan.php?startDate=${startInput.value}&endDate=${endInput.value}&page=${page}&limit=${limit}&search=${search}&status=${status}&sortBy=${sortBy}&sortOrder=${sortOrder}&exclude_dmr=1`;

        const response = await fetchData(url);
        const results = response.data || [];
        const pagination = response.pagination || { total: 0, page: 1, totalPages: 1 };

        window._rawKunjunganData = window._rawKunjunganData || {};
        window._rawKunjunganData['Resume_Analisis'] = results;

        // Use the global stats from the API response
        const stats = response.stats || { total: 0, diarsip: 0, dikembalikan: 0, masa_tenggang: 0, lengkap: 0 };
        const total = stats.total || 0;
        const diarsip = stats.diarsip || 0;
        const dikembalikan = stats.dikembalikan || 0;
        const masaTenggang = stats.masa_tenggang || 0;

        document.getElementById('statTotalVisits').textContent = total;
        document.getElementById('statAnalyzed').textContent = diarsip;
        document.getElementById('statPending').textContent = dikembalikan;
        document.getElementById('statReview').textContent = masaTenggang;

        // Render table
        renderRealTable(results, 'patientTableBody');

        // Render server-side pagination UI if table container exists
        renderKunjunganPagination(pagination, 'kunjunganPagination', 'updateDashboardData');
    } catch (err) {
        console.error('Dashboard refresh failed:', err);
    }
}

window.initLaporanDMR = async function () {
    const startInput = document.getElementById('dmrStartDate');
    const endInput = document.getElementById('dmrEndDate');

    if (startInput && endInput && (!startInput.value || !endInput.value)) {
        const formatDate = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };
        const today = new Date();
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(today.getDate() - 30);
        endInput.value = formatDate(thirtyDaysAgo);
        const threeMonthsAgo = new Date(thirtyDaysAgo);
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 2);
        startInput.value = formatDate(threeMonthsAgo);
    }

    if (startInput && endInput) {
        startInput.addEventListener('change', () => { window.currentKunjunganPage = 1; updateDmrData(); });
        endInput.addEventListener('change', () => { window.currentKunjunganPage = 1; updateDmrData(); });
    }

    const searchInput = document.getElementById('dmrSearch');
    if (searchInput) {
        let dmrDebounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(dmrDebounceTimer);
            dmrDebounceTimer = setTimeout(() => {
                window.currentKunjunganPage = 1;
                updateDmrData();
            }, 300);
        });
    }

    // Ensure data loads immediately when the page is visited
    setTimeout(() => {
        updateDmrData();
    }, 50);
};

window.updateDmrData = async function () {
    const startInput = document.getElementById('dmrStartDate');
    const endInput = document.getElementById('dmrEndDate');
    if (!startInput || !endInput) return;

    try {
        const page = window.currentKunjunganPage || 1;
        const limit = 10;
        const searchInput = document.getElementById('dmrSearch');
        const search = searchInput ? encodeURIComponent(searchInput.value) : '';
        const sortBy = window.currentSortBy || 'created_at';
        const sortOrder = window.currentSortOrder || 'DESC';

        const url = `kunjungan.php?startDate=${startInput.value}&endDate=${endInput.value}&page=${page}&limit=${limit}&search=${search}&status=DMR&sortBy=${sortBy}&sortOrder=${sortOrder}`;

        const response = await fetchData(url);
        const results = response.data || [];
        const pagination = response.pagination || { total: 0, page: 1, totalPages: 1 };

        window._rawKunjunganData = window._rawKunjunganData || {};
        window._rawKunjunganData['Laporan_DMR'] = results;

        renderRealTable(results, 'dmrTableBody');
        renderKunjunganPagination(pagination, 'dmrPagination', 'updateDmrData');
    } catch (err) {
        console.error('DMR refresh failed:', err);
    }
};

function renderKunjunganPagination(pagination, containerId = 'kunjunganPagination', updateFnName = 'updateDashboardData') {
    let container = document.getElementById(containerId);
    if (!container) {
        // Create it if it doesn't exist, place it after the table body's parent table
        const tbodyId = containerId === 'dmrPagination' ? 'dmrTableBody' : 'patientTableBody';
        const tbody = document.getElementById(tbodyId);
        if (tbody) {
            const tableContainer = tbody.closest('.table-container');
            if (tableContainer) {
                container = document.createElement('div');
                container.id = containerId;
                container.className = 'pagination-container mt-3';
                tableContainer.parentNode.insertBefore(container, tableContainer.nextSibling);
            }
        }
    }
    if (!container) return;

    if (pagination.totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `
        <div class="pagination d-flex" style="justify-content: space-between; align-items: center; font-size: 0.875rem;">
            <span>Halaman ${pagination.page} dari ${pagination.totalPages} (Total data: ${pagination.total})</span>
            <div class="page-controls" style="display:flex; gap: 0.5rem;">
                <button class="btn btn-outline btn-sm" ${pagination.page === 1 ? 'disabled' : ''} onclick="window.currentKunjunganPage = ${pagination.page - 1}; ${updateFnName}();">
                    <i class="ph ph-caret-left"></i> Sebelumnya
                </button>
                <button class="btn btn-outline btn-sm" ${pagination.page === pagination.totalPages ? 'disabled' : ''} onclick="window.currentKunjunganPage = ${pagination.page + 1}; ${updateFnName}();">
                    Berikutnya <i class="ph ph-caret-right"></i>
                </button>
            </div>
        </div>
    `;
    container.innerHTML = html;
}

window.exportKunjunganToExcel = function (pageId) {
    const rawData = window._rawKunjunganData && window._rawKunjunganData[pageId];
    if (!rawData || rawData.length === 0) {
        alert('Tidak ada data untuk diekspor!');
        return;
    }

    if (typeof XLSX === 'undefined') {
        alert('Library Export Excel (SheetJS) belum dimuat.');
        return;
    }

    const excelRows = [];

    rawData.forEach((visit, index) => {
        const no = index + 1;
        const tglKeluar = visit.tgl_keluar ? new Date(visit.tgl_keluar).toLocaleDateString('id-ID') : '-';
        const namaPasien = visit.pasien_name || 'Pasien Anonim';
        const rm = visit.pasien_id_real || visit.pasien_id || '-';
        const ruangan = visit.ruangan_name || '-';
        const dpjp = visit.dpjp_name || '-';
        const tglAnalisis = visit.created_at ? new Date(visit.created_at).toLocaleDateString('id-ID') : '-';
        const statusKunjungan = visit.status_kunjungan;

        const details = visit.dokumen_detail || [];

        if (details.length === 0) {
            excelRows.push({
                'No': no,
                'Tgl Keluar': tglKeluar,
                'Nama Pasien': namaPasien,
                'No. RM': rm,
                'Ruangan': ruangan,
                'DPJP': dpjp,
                'Tgl Analisis': tglAnalisis,
                'Status Kunjungan': statusKunjungan,
                'Nama Dokumen': '-',
                'Status Dokumen': '-',
                'Tersangka (Petugas)': '-'
            });
        } else {
            details.forEach(doc => {
                excelRows.push({
                    'No': no,
                    'Tgl Keluar': tglKeluar,
                    'Nama Pasien': namaPasien,
                    'No. RM': rm,
                    'Ruangan': ruangan,
                    'DPJP': dpjp,
                    'Tgl Analisis': tglAnalisis,
                    'Status Kunjungan': statusKunjungan,
                    'Nama Dokumen': doc.dokumen_name || doc.dokumen_id,
                    'Status Dokumen': doc.status_kelengkapan || '-',
                    'Tersangka (Petugas)': doc.pengisi_tersangka || '-'
                });
            });
        }
    });

    const ws = XLSX.utils.json_to_sheet(excelRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data Analisis");

    const cols = Object.keys(excelRows[0] || {}).map(k => ({ wch: Math.max(k.length, 15) }));
    ws['!cols'] = cols;

    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Export_${pageId}_${dateStr}.xlsx`;

    XLSX.writeFile(wb, filename);
};

function setupNavigation() {
    const navLinks = document.querySelectorAll('.sidebar-nav .nav-link[data-target]');

    navLinks.forEach(link => {
        link.addEventListener('click', async (e) => {
            e.preventDefault();

            // 1. Remove active class from all nav items
            document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
                item.classList.remove('active');
            });

            // 2. Add active class to clicked item's parent li
            e.currentTarget.parentElement.classList.add('active');

            // 3. Get target view ID
            const targetId = e.currentTarget.getAttribute('data-target');

            // 4. Hide all views
            document.querySelectorAll('.view-section').forEach(view => {
                view.classList.remove('active');
            });

            // 5. Show target view & Load Content Dynamically if needed
            const targetView = document.getElementById(targetId);
            if (targetView) {
                targetView.classList.add('active');

                // Dynamic Loading Check
                const contentUrl = targetView.getAttribute('data-url');
                if (contentUrl && !targetView.classList.contains('loaded')) {
                    try {
                        const response = await fetch(contentUrl);
                        const html = await response.text();

                        // Extract just the inner contents from the section in the fetched file
                        const tempDiv = document.createElement('div');
                        tempDiv.innerHTML = html;
                        const newSection = tempDiv.querySelector('.view-section');
                        if (newSection) {
                            targetView.innerHTML = newSection.innerHTML;
                        } else {
                            targetView.innerHTML = html; // Fallback
                        }

                        targetView.classList.add('loaded');

                        // Re-bind dynamically loaded form handlers and inputs
                        if (typeof setupFormSubmission === 'function') setupFormSubmission();
                        if (typeof setupInputFormatting === 'function') setupInputFormatting();

                        // Trigger specific initialization and wait for data to load
                        await triggerViewInitializer(targetId);
                    } catch (err) {
                        console.error('Error loading content:', err);
                        targetView.innerHTML = `<p class="text-red p-4">Gagal memuat konten dari <code>${contentUrl}</code></p>`;
                    }
                } else {
                    // Force re-initialization if navigating back to load fresh data
                    // Ensure previous tables/dropdowns are cleared and re-fetched
                    const loaderHtml = `
                    <div class="loader-container text-center py-5">
                        <i class="ph ph-spinner ph-spin" style="font-size: 2rem;"></i>
                        <p>Memperbarui Data...</p>
                    </div>`;

                    // We can choose to show a loader overlay if needed,
                    // but for now, we just wait for the triggerViewInitializer to resolve
                    // so the table updates seamlessly.

                    await triggerViewInitializer(targetId);
                }
            }
        });
    });
}

async function triggerViewInitializer(targetId) {
    const viewInitializers = {
        'view-master-unit': typeof initMasterUnit === 'function' ? initMasterUnit : null,
        'view-master-ruangan': typeof initMasterRuangan === 'function' ? initMasterRuangan : null,
        'view-master-dokumen': typeof initMasterDokumen === 'function' ? initMasterDokumen : null,
        'view-master-pasien': typeof initMasterPasien === 'function' ? initMasterPasien : null,
        'view-master-dokter': typeof initMasterDokter === 'function' ? initMasterDokter : null,
        'view-master-kunjungan': typeof initMasterKunjungan === 'function' ? initMasterKunjungan : null,
        'view-resume-analisis': typeof updateDashboardData === 'function' ? updateDashboardData : null,
        'view-laporan-klpcm': typeof initLaporanKLPCM === 'function' ? initLaporanKLPCM : null,
        'view-laporan-dmr': typeof initLaporanDMR === 'function' ? initLaporanDMR : null,
        'view-laporan-informed': typeof renderKomponenData === 'function' ? renderKomponenData : null,
        'view-dashboard': typeof renderDashboardCharts === 'function' ? renderDashboardCharts : null,
        'view-pengaturan': typeof initPengaturan === 'function' ? initPengaturan : null
    };

    const initializer = viewInitializers[targetId];
    if (initializer) {
        try {
            await initializer();
        } catch (error) {
            console.error(`Error initializing view ${targetId}:`, error);
        }
    }
}

function getStatusBadge(status) {
    switch (status) {
        case 'Selesai':
            return '<span class="badge badge-success"><i class="ph-fill ph-check-circle"></i> Selesai</span>';
        case 'Menunggu':
            return '<span class="badge badge-warning"><i class="ph-fill ph-clock"></i> Menunggu AI</span>';
        case 'Perlu Tinjauan':
            return '<span class="badge badge-danger"><i class="ph-fill ph-warning-circle"></i> Perlu Tinjauan</span>';
        default:
            return `<span class="badge">${status}</span>`;
    }
}

function getRiskBadge(risk) {
    switch (risk) {
        case 'Tinggi':
            return '<span class="status-dot risk-high">Tinggi</span>';
        case 'Sedang':
            return '<span class="status-dot risk-medium">Sedang</span>';
        case 'Rendah':
            return '<span class="status-dot risk-low">Rendah</span>';
        default:
            return '';
    }
}

function renderRealTable(data, tbodyId = 'patientTableBody') {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = '';

    if (data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4">Tidak ada data untuk periode ini</td></tr>';
        return;
    }

    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    data.forEach(item => {
        const tr = document.createElement('tr');

        // Parse created Date
        const tglAnalisis = new Date(item.created_at);
        const tglAnalisisStr = tglAnalisis.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' });

        // Parse Tgl Keluar
        const tglKeluarStr = item.tgl_keluar ? new Date(item.tgl_keluar).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';

        // Details Logic
        const details = item.dokumen_detail || [];

        // Global Status
        let globalStatus = 'Lengkap';
        const tglAnalisisObj = new Date(item.created_at);
        const tglKeluarObj = item.tgl_keluar ? new Date(item.tgl_keluar) : new Date();
        const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const twentyFiveDaysAgo = new Date(); twentyFiveDaysAgo.setDate(twentyFiveDaysAgo.getDate() - 25);

        if (item.status_kunjungan === 'Diarsip') {
            globalStatus = 'Diarsip';
        } else {
            const adaPR = details.some(d => d.status_kelengkapan === 'Belum Lengkap' || d.status_kelengkapan === 'Tidak Ada');
            if (adaPR) {
                if (tglKeluarObj < thirtyDaysAgo) {
                    globalStatus = 'DMR';
                } else if (tglKeluarObj < twentyFiveDaysAgo) {
                    globalStatus = 'Masa Tenggang';
                } else {
                    globalStatus = 'Dikembalikan';
                }
            }
        }

        // Status Badge UI
        let statusBadge = '';
        if (globalStatus === 'Diarsip') {
            statusBadge = '<span class="badge" style="background-color: var(--gray-200); color: var(--gray-700);"><i class="ph-fill ph-archive"></i> Diarsip</span>';
        } else if (globalStatus === 'DMR') {
            statusBadge = '<span class="badge" style="background-color: #4c1d95; color: #fff;"><i class="ph-fill ph-warning-octagon"></i> DMR</span>';
        } else if (globalStatus === 'Masa Tenggang') {
            statusBadge = '<span class="badge badge-danger"><i class="ph-fill ph-clock-countdown"></i> Masa Tenggang</span>';
        } else if (globalStatus === 'Dikembalikan') {
            statusBadge = '<span class="badge" style="background-color: #fef08a; color: #854d0e;"><i class="ph-fill ph-warning-circle"></i> Dikembalikan</span>';
        } else {
            statusBadge = '<span class="badge badge-success"><i class="ph-fill ph-check-circle"></i> Lengkap</span>';
        }

        // Tersangka Logic Map: { "TersangkaName": hasPR (boolean) }
        const tersangkaMap = {};
        details.forEach(d => {
            if (!d.pengisi_tersangka) return;
            const tList = smartSplitTersangka(d.pengisi_tersangka);
            const hasPR = (d.status_kelengkapan === 'Belum Lengkap' || d.status_kelengkapan === 'Tidak Ada');

            tList.forEach(t => {
                let displayName = t;
                const lowerT = t.toLowerCase();

                if (lowerT.includes('dokter')) displayName = 'Dokter';
                else if (lowerT.includes('perawat')) displayName = 'Perawat';

                if (tersangkaMap[displayName] === undefined) {
                    tersangkaMap[displayName] = hasPR;
                } else if (hasPR) {
                    tersangkaMap[displayName] = true;
                }
            });
        });

        // Generate Tersangka Bubbles
        const bubblesArr = Object.keys(tersangkaMap).map(name => {
            const isPR = tersangkaMap[name];
            let bgColor = '#D1FAE5'; let textColor = '#10B981'; // Hijau
            if (isPR) {
                if (globalStatus === 'DMR') {
                    bgColor = '#EDE9FE'; textColor = '#6D28D9'; // Ungu
                } else if (globalStatus === 'Masa Tenggang') {
                    bgColor = '#FEE2E2'; textColor = '#EF4444'; // Merah
                } else {
                    bgColor = '#FEF3C7'; textColor = '#F59E0B'; // Kuning
                }
            }
            return `<span style="white-space: nowrap; padding: 4px 10px; font-size: 0.75rem; border-radius: 99px; margin-bottom: 4px; display: inline-block; background-color: ${bgColor}; color: ${textColor}; font-weight: 700;">${name}</span>`;
        });

        let bubblesHtml = bubblesArr.join(' ');

        // Row Action UI
        let actionHtml = '';

        if (globalStatus === 'Diarsip') {
            // Archived visits: Only Batal Arsip
            actionHtml = `
                <button class="btn btn-outline is-small" onclick="window.unarchiveKunjungan('${item.id}')" title="Batal Arsip" style="border-color:var(--warning); color:var(--warning); white-space:nowrap; padding: 0 10px;">
                    <i class="ph ph-arrow-counter-clockwise"></i> Batal Arsip
                </button>
            `;
        } else {
            // Active visits: Standard Actions: Print, Edit, and Archive (if complete)
            actionHtml = `
                <button class="btn btn-primary is-small" onclick="window.previewPrKunjungan('${item.id}')" title="Cetak PR"><i class="ph ph-printer"></i></button>
                <button class="btn btn-outline is-small" onclick="window.editKunjungan('${item.id}')" title="Edit"><i class="ph ph-pencil"></i></button>
            `;

            // Archive Button logic based on completeness
            if (globalStatus === 'Lengkap') {
                actionHtml += `<button class="btn btn-outline is-small" onclick="window.archiveKunjungan('${item.id}')" title="Arsipkan" style="border-color:#10B981; color:#10B981;"><i class="ph ph-archive"></i></button>`;
            } else {
                actionHtml += `<button class="btn is-small" disabled title="Lengkapi untuk Arsip" style="background:#f1f5f9; color:#94a3b8; opacity:0.5;"><i class="ph ph-archive"></i></button>`;
            }
        }

        tr.innerHTML = `
            <td class="text-sm">${tglKeluarStr}</td>
            <td>
                <div style="display:flex; flex-direction:column; gap:2px;">
                    <span class="font-semibold" style="color:var(--text-dark);">${item.pasien_name || 'Pasien Anonim'}</span>
                    <small style="color:var(--text-muted); font-size:0.75rem;">${item.pasien_id_real || item.pasien_id}</small>
                </div>
            </td>
            <td class="text-sm">${tglAnalisisStr}</td>
            <td>${statusBadge}</td>
            <td><div style="display:flex; flex-wrap:wrap; gap:4px; max-width: 200px;">${bubblesHtml || '<span class="text-muted">-</span>'}</div></td>
            <td class="text-sm">${item.petugas_rm || '-'}</td>
            <td>
                <div style="display:flex; align-items:center; gap:0.25rem;">
                    ${actionHtml}
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.archiveKunjungan = async function (id) {
    if (!confirm('Anda yakin ingin mengubah status kunjungan ini menjadi Diarsip? Aksi ini akan mengunci status kunjungan.')) return;
    try {
        const res = await fetch(`${API_BASE_URL}/kunjungan.php`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: id, action: 'archive' })
        });
        if (!res.ok) throw new Error('API request failed');
        window.updateDashboardData();
    } catch (err) {
        console.error('Archive error:', err);
        alert('Gagal mengarsipkan kunjungan');
    }
}

window.unarchiveKunjungan = async function (id) {
    if (!confirm('Anda yakin ingin membatalkan pengarsipan? Kunjungan ini akan kembali aktif dan dapat diedit.')) return;
    try {
        const res = await fetch(`${API_BASE_URL}/kunjungan.php`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: id, action: 'unarchive' })
        });
        if (!res.ok) throw new Error('API request failed');
        window.updateDashboardData();
    } catch (err) {
        console.error('Unarchive error:', err);
        alert('Gagal membatalkan arsip');
    }
}

window.editKunjungan = async function (id) {
    const modal = document.getElementById('globalEditModal');
    const title = document.getElementById('editModalTitle');
    const formContent = document.getElementById('editFormContent');
    window._editDokumenPage = 1; // Reset to page 1
    const typeInput = document.getElementById('editFormTipe');
    const oldIdInput = document.getElementById('editFormOldId');

    // Show Loading state in modal
    formContent.innerHTML = `<div class="text-center py-5"><i class="ph ph-spinner ph-spin" style="font-size:2rem;"></i><p>Memuat Data Kunjungan...</p></div>`;
    modal.classList.add('visible');
    const modalContainer = modal.querySelector('.modal-container');
    modalContainer.classList.add('modal-xl');
    modalContainer.classList.add('visible');

    try {
        // Fetch all dependencies in parallel
        const [kunjunganData, dokterList, ruanganList, docList] = await Promise.all([
            fetchData(`kunjungan.php?id=${id}`),
            fetchData('dokter.php'),
            fetchData('ruangan.php'),
            fetchData('dokumen.php')
        ]);

        const item = Array.isArray(kunjunganData) ? kunjunganData.find(r => r.id === id) : kunjunganData;
        if (!item) throw new Error('Data kunjungan tidak ditemukan');

        // Update memory for unit logic if needed
        if (Array.isArray(ruanganList)) window.unitOptionsMemory = ruanganList;
        try {
            const allUnits = await fetchData('unit.php');
            if (Array.isArray(allUnits)) window.unitOptionsMemory = allUnits;
        } catch (e) { }

        if (Array.isArray(docList)) {
            window.dokumenOptionsMemory = docList.map(d => `<option value="${d.id}">${d.id} - ${d.name}</option>`).join('');
        }

        typeInput.value = 'kunjungan';
        oldIdInput.value = id;
        title.textContent = 'Edit Analisis Rekam Medis';

        // Prepare choices
        const dokterOptions = dokterList.map(d => `<option value="${d.name}">${d.name} (${d.spesialis})</option>`).join('');
        const ruanganOptions = ruanganList.map(r => `<option value="${r.id}" ${r.id === item.ruangan_id ? 'selected' : ''}>${r.name}</option>`).join('');

        let statusKasusArr = [];
        if (typeof item.status_kasus === 'string') {
            statusKasusArr = item.status_kasus.split(',').map(s => s.trim());
        } else if (Array.isArray(item.status_kasus)) {
            statusKasusArr = item.status_kasus;
        }

        const generatePill = (val) => `<label class="checkbox-pill"><input type="checkbox" name="status_kasus[]" value="${val}" ${statusKasusArr.includes(val) ? 'checked' : ''}> ${val}</label>`;

        // Build HTML
        formContent.innerHTML = `
            <div class="form-section">
                <div class="form-header">
                    <h3><i class="ph ph-user"></i> Identitas & Encounter</h3>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label class="form-label">No. Rekam Medis</label>
                        <input type="text" name="pasien_id" value="${item.pasien_id}" class="form-control" readonly style="background:#f1f5f9;">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Nama Pasien</label>
                        <input type="text" value="${item.pasien_name || ''}" class="form-control" readonly style="background:#f1f5f9;">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tgl Masuk</label>
                        <input type="date" name="tgl_masuk" value="${item.tgl_masuk ? item.tgl_masuk.split(' ')[0] : ''}" class="form-control" readonly style="background:#f1f5f9;">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tgl Keluar</label>
                        <input type="date" name="tgl_keluar" value="${item.tgl_keluar ? item.tgl_keluar.split(' ')[0] : ''}" class="form-control" readonly style="background:#f1f5f9;">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tgl Terima RM</label>
                        <input type="date" name="tgl_terima_rm" value="${item.tgl_terima_rm ? item.tgl_terima_rm.split(' ')[0] : ''}" class="form-control" readonly style="background:#f1f5f9;">
                    </div>
                    <div class="form-group">
                        <label class="form-label required">DPJP</label>
                        <select id="edit_dpjpName" name="dpjp_name" class="form-control" required>
                            <option value="" disabled>Pilih DPJP...</option>
                            ${dokterList.map(d => `<option value="${d.name}" ${item.dpjp_name === d.name ? 'selected' : ''}>${d.name} (${d.spesialis})</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group" style="grid-column: span 2;">
                        <label class="form-label">Dokter Terlibat Lainnya</label>
                        <select id="edit_dokterTerlibat" name="dokter_terlibat[]" class="form-control" multiple>
                            ${dokterList.map(d => {
            let isSelected = false;
            if (Array.isArray(item.dokter_terlibat)) {
                isSelected = item.dokter_terlibat.includes(d.name);
            } else if (typeof item.dokter_terlibat === 'string') {
                isSelected = item.dokter_terlibat.split(',').map(s => s.trim()).includes(d.name);
            }
            return `<option value="${d.name}" ${isSelected ? 'selected' : ''}>${d.name} (${d.spesialis})</option>`;
        }).join('')}
                        </select>
                    </div>
                </div>
            </div>

            <div class="form-section mt-4">
                <div class="form-header">
                    <h3><i class="ph ph-activity"></i> Detail Kasus</h3>
                </div>
                <div class="form-group mb-3">
                    <label class="form-label">Status Kasus Prioritas</label>
                    <div class="checkbox-group row-group" id="edit_statusKasusGroup">
                        ${['KLL', 'Hemodialisa', 'Transfusi', 'Operatif', 'Intensif', 'Persalinan', 'Meninggal', 'Rujuk'].map(generatePill).join('')}
                    </div>
                </div>
                <div class="form-grid">
                    <div class="form-group">
                        <label class="form-label required">Ruang Perawatan Keluar</label>
                        <select id="edit_ruanganId" name="ruangan_id" class="form-control" required>
                            ${ruanganOptions}
                        </select>
                    </div>
                    <div class="form-group" style="grid-column: span 2;">
                        <label class="form-label">Keterangan</label>
                        <textarea name="keterangan" class="form-control" rows="1">${item.keterangan || ''}</textarea>
                    </div>
                </div>
            </div>

            <div class="form-section mt-4">
                <div class="form-header d-flex" style="display:flex; justify-content:space-between; align-items:center;">
                    <h3><i class="ph ph-list-checks"></i> Kelengkapan Dokumen</h3>
                    <button type="button" class="btn btn-outline is-small" id="btnEditAddRow">
                        <i class="ph ph-plus"></i> Tambah Dokumen
                    </button>
                </div>
                <div class="table-container" style="border: 1px solid var(--border-color); border-radius: 8px;">
                    <style>
                        /* Expand Modal Size */
                        #globalEditModal .modal-container {
                            max-width: 1440px !important;
                            width: 95% !important;
                        }

                        .edit-dokumen-table { 
                            table-layout: fixed !important; 
                            width: 100% !important;
                            border-collapse: separate;
                            border-spacing: 0;
                            margin: 0 !important;
                        }
                        .edit-dokumen-table th, .edit-dokumen-table td { 
                            overflow: hidden; 
                            text-overflow: ellipsis; 
                            white-space: nowrap; 
                            padding: 0.5rem 0.25rem !important;
                            font-size: 11px;
                        }
                        .edit-dokumen-table tr:hover td {
                            background-color: #f8fafc;
                        }
                        .edit-dokumen-table .row-number { width: 30px !important; text-align: center; color: var(--text-muted); }
                        .edit-dokumen-table .col-dokumen-name { width: 350px !important; }
                        .edit-dokumen-table .col-checklist { width: 24px !important; text-align: center; padding: 0.5rem 0 !important; }
                        .edit-dokumen-table .col-status { width: 150px !important; }
                        .edit-dokumen-table .col-tersangka { width: 320px !important; }
                        .edit-dokumen-table .col-aksi { width: 40px !important; text-align: center; }
                        
                        /* Group Header Styling with Transparency */
                        .edit-dokumen-table thead tr th {
                            background: rgba(248, 250, 252, 0.9);
                            backdrop-filter: blur(4px);
                            color: #64748b;
                            border-bottom: 1px solid #e2e8f0;
                            border-right: 1px solid #f1f5f9;
                            text-transform: uppercase;
                            letter-spacing: 0.025em;
                            font-size: 10px;
                        }
                        .edit-dokumen-table .header-autentikasi { background-color: rgba(236, 243, 255, 0.8) !important; color: #1e40af !important; border-left: 1px solid #e2e8f0; }
                        .edit-dokumen-table .header-penulisan { background-color: rgba(240, 253, 244, 0.8) !important; color: #15803d !important; border-left: 1px solid #e2e8f0; }
                        .edit-dokumen-table .header-identitas { border-left: 1px solid #e2e8f0; }

                        /* Marquee zone constraint */
                        .edit-dokumen-table .dok-select-text-zone { 
                            width: 100%; 
                            max-width: 320px;
                        }

                        /* Tersangka Searchable Select Styling */
                        .edit-dokumen-table .searchable-select-display {
                            padding: 2px 6px !important;
                            min-height: 28px !important;
                            font-size: 10px !important;
                        }
                        .edit-dokumen-table .searchable-select-tag {
                            padding: 1px 6px !important;
                            font-size: 9px !important;
                            border-radius: 4px !important;
                            background: var(--primary) !important;
                            color: white !important;
                        }

                        /* Checkbox size tuning */
                        .edit-dokumen-table input[type="checkbox"] {
                            width: 15px;
                            height: 15px;
                            margin: 0;
                            cursor: pointer;
                            accent-color: #0ea5e9;
                        }
                        
                        /* Sticky rows fixes for transparency */
                        .edit-dokumen-table thead {
                            position: sticky;
                            top: 0;
                            z-index: 10;
                        }
                    </style>
                    <table class="data-table edit-dokumen-table">
                        <thead style="position:sticky; top:0; z-index:10; background:white;">
                            <tr>
                                <th rowspan="2" class="row-number">No</th>
                                <th rowspan="2" class="col-dokumen-name">Jenis Dokumen</th>
                                <th class="header-identitas col-checklist compact-cell" rowspan="2" title="IDENTITAS PASIEN">IDT</th>
                                <th colspan="5" class="header-autentikasi">AUTENTIKASI</th>
                                <th colspan="4" class="header-penulisan">PENULISAN</th>
                                <th rowspan="2" class="col-status">Status</th>
                                <th rowspan="2" class="col-tersangka">Tersangka / Unit</th>
                                <th rowspan="2" class="col-aksi">Aksi</th>
                            </tr>
                            <tr>
                                <th title="WAKTU" class="header-autentikasi col-checklist compact-cell">WKT</th>
                                <th title="NAMA" class="header-autentikasi col-checklist compact-cell">NM</th>
                                <th title="TTD DOKTER" class="header-autentikasi col-checklist compact-cell">T.DOK</th>
                                <th title="TTD PERAWAT" class="header-autentikasi col-checklist compact-cell">T.PER</th>
                                <th title="TTD PASIEN" class="header-autentikasi col-checklist compact-cell">T.PAS</th>
                                <th title="TERBACA" class="header-penulisan col-checklist compact-cell">BACA</th>
                                <th title="SINGKATAN" class="header-penulisan col-checklist compact-cell">SGKT</th>
                                <th title="KOREKSI" class="header-penulisan col-checklist compact-cell">KOR</th>
                                <th title="BAGIAN KOSONG" class="header-penulisan col-checklist compact-cell">KOS</th>
                            </tr>
                        </thead>
                        <tbody id="tbodyEditKunjungan"></tbody>
                    </table>
                </div>
                <div id="paginasiEditDokumen" style="margin-top: 1rem;"></div>
            </div>
        `;

        // Initialize searchable selects for header
        initSearchableSelect('edit_dpjpName', 'Pilih DPJP...');
        initSearchableSelect('edit_dokterTerlibat', 'Pilih Dokter Terlibat...');
        initSearchableSelect('edit_ruanganId', 'Pilih Ruang Perawatan...');

        // Populate detail rows
        const details = item.dokumen_detail || [];
        const tbody = document.getElementById('tbodyEditKunjungan');

        for (const detail of details) {
            await window.addDokumenRow(detail.dokumen_id, false, 'tbodyEditKunjungan');
            const newRow = tbody.lastElementChild;

            if (newRow) {
                // Set all 10 checkboxes
                newRow.querySelector('[name="cek_idt[]"]').checked = detail.cek_idt == 1;
                newRow.querySelector('[name="cek_waktu[]"]').checked = detail.cek_waktu == 1;
                newRow.querySelector('[name="cek_nama[]"]').checked = detail.cek_nama == 1;
                newRow.querySelector('[name="cek_tdok[]"]').checked = detail.cek_tdok == 1;
                newRow.querySelector('[name="cek_tper[]"]').checked = detail.cek_tper == 1;
                newRow.querySelector('[name="cek_tpas[]"]').checked = detail.cek_tpas == 1;
                newRow.querySelector('[name="cek_terbaca[]"]').checked = detail.cek_terbaca == 1;
                newRow.querySelector('[name="cek_singkatan[]"]').checked = detail.cek_singkatan == 1;
                newRow.querySelector('[name="cek_koreksi[]"]').checked = detail.cek_koreksi == 1;
                newRow.querySelector('[name="cek_bagian_kosong[]"]').checked = detail.cek_bagian_kosong == 1;

                // Set status
                const statusSel = newRow.querySelector('[name="status_kelengkapan[]"]');
                if (statusSel) statusSel.value = detail.status_kelengkapan;

                // Set Tersangka (Wait for handleDokumenSelect to finish)
                const tersangkaSel = newRow.querySelector('[name="pengisi_tersangka[]"]');
                if (tersangkaSel && detail.pengisi_tersangka) {
                    const values = detail.pengisi_tersangka.split(',').map(v => v.trim());
                    Array.from(tersangkaSel.options).forEach(opt => {
                        if (values.includes(opt.value)) opt.selected = true;
                    });
                    // Trigger the searchable select internal sync
                    tersangkaSel.dispatchEvent(new Event('change'));
                }
            }
        }

        // Initialize pagination for the edit table
        if (typeof window.renderDokumenPagination === 'function') {
            window.renderDokumenPagination('tbodyEditKunjungan');
        }

        // Handle priority case auto-populate in Edit Modal
        const editStatusGroup = document.getElementById('edit_statusKasusGroup');
        if (editStatusGroup) {
            editStatusGroup.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                cb.addEventListener('change', () => window.autoPopulateDocuments(editStatusGroup, 'tbodyEditKunjungan'));
            });
        }

        // Sync DPJP changes to tersangka in Edit Modal
        const editDpjp = document.getElementById('edit_dpjpName');
        if (editDpjp) {
            editDpjp.addEventListener('change', () => window.syncAllDokterToTersangka('edit_dpjpName', 'edit_dokterTerlibat', 'tbodyEditKunjungan'));
        }
        const editTerlibat = document.getElementById('edit_dokterTerlibat');
        if (editTerlibat) {
            editTerlibat.addEventListener('change', () => window.syncAllDokterToTersangka('edit_dpjpName', 'edit_dokterTerlibat', 'tbodyEditKunjungan'));
        }

        // Add Row Button Listener
        document.getElementById('btnEditAddRow').onclick = () => window.addDokumenRow(null, false, 'tbodyEditKunjungan');

        // Override Save Button
        const saveBtn = modal.querySelector('.btn-primary');
        saveBtn.innerHTML = '<i class="ph ph-floppy-disk"></i> Simpan';
        saveBtn.onclick = async () => {
            const form = document.getElementById('editForm');
            const headerData = new FormData(form);

            const headerObj = {
                pasien_id: headerData.get('pasien_id'),
                tgl_masuk: headerData.get('tgl_masuk'),
                tgl_keluar: headerData.get('tgl_keluar'),
                tgl_terima_rm: headerData.get('tgl_terima_rm'),
                ruangan_id: headerData.get('ruangan_id'),
                dpjp_name: headerData.get('dpjp_name'),
                dokter_terlibat: headerData.getAll('dokter_terlibat[]'),
                status_kasus: headerData.getAll('status_kasus[]'),
                keterangan: headerData.get('keterangan'),
                petugas_rm: item.petugas_rm || sessionStorage.getItem('user_name')
            };

            const detailsArray = [];
            const rows = Array.from(tbody.children);
            rows.forEach(row => {
                const tersangkaSelect = row.querySelector('[name="pengisi_tersangka[]"]');
                const tersangkaValue = tersangkaSelect.multiple
                    ? Array.from(tersangkaSelect.selectedOptions).map(o => o.value).join(', ')
                    : tersangkaSelect.value;

                detailsArray.push({
                    dokumen_id: row.querySelector('[name="dokumen_id[]"]').value,
                    status_kelengkapan: row.querySelector('[name="status_kelengkapan[]"]').value,
                    pengisi_tersangka: tersangkaValue,
                    cek_idt: row.querySelector('[name="cek_idt[]"]')?.checked ? 1 : 0,
                    cek_waktu: row.querySelector('[name="cek_waktu[]"]')?.checked ? 1 : 0,
                    cek_nama: row.querySelector('[name="cek_nama[]"]')?.checked ? 1 : 0,
                    cek_tdok: row.querySelector('[name="cek_tdok[]"]')?.checked ? 1 : 0,
                    cek_tper: row.querySelector('[name="cek_tper[]"]')?.checked ? 1 : 0,
                    cek_tpas: row.querySelector('[name="cek_tpas[]"]')?.checked ? 1 : 0,
                    cek_terbaca: row.querySelector('[name="cek_terbaca[]"]')?.checked ? 1 : 0,
                    cek_singkatan: row.querySelector('[name="cek_singkatan[]"]')?.checked ? 1 : 0,
                    cek_koreksi: row.querySelector('[name="cek_koreksi[]"]')?.checked ? 1 : 0,
                    cek_bagian_kosong: row.querySelector('[name="cek_bagian_kosong[]"]')?.checked ? 1 : 0
                });
            });

            try {
                const payload = { id: id, action: 'fullUpdate', header: headerObj, detail: detailsArray };
                const res = await fetch(`${API_BASE_URL}/kunjungan.php`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!res.ok) throw new Error('Update gagal');
                alert('Data Kunjungan berhasil diperbarui!');
                modal.classList.remove('visible');
                modalContainer.classList.remove('modal-xl');
                window.updateDashboardData();
            } catch (err) {
                alert('Gagal simpan: ' + err.message);
            }
        };

    } catch (err) {
        console.error('Error opening edit modal:', err);
        formContent.innerHTML = `<div class="alert alert-danger">Gagal memuat data: ${err.message}</div>`;
    }
}

// Ensure addDokumenRow can be robust if we make changes to checkboxes


window.viewKunjunganDetail = function (id) {
    if (typeof openAnalysisModal === 'function') openAnalysisModal(id);
}

function openAnalysisModal(patientId) {
    // For now, since we integrated with real Kunjungan, let's find the item in our fetched data
    // Usually we might want to fetch detail again or just use memory.
    // However, the dashboard might not have mockPatients updated.
    // If openAnalysisModal is called with KNJ-..., we should handle it.

    // For simplicity, let's assume it works if we have the data.
    const patient = (window.mockPatients || []).find(p => p.id === patientId);
    if (!patient) {
        console.warn('Patient/Kunjungan detail not found in mockData:', patientId);
        // showToast('Detail data belum sinkron dengan dashboard', 'info');
        return;
    }

    // Populate modal
    document.getElementById('modalPatientName').textContent = patient.name;
    document.getElementById('modalRM').textContent = patient.id;
    document.getElementById('modalDate').textContent = `${new Date().toLocaleDateString('id-ID')} ${patient.timeIn || ''}`;

    document.getElementById('modalAiSummary').textContent = patient.aiSummary || 'Analisis dokumen rekam medis menunjukkan tingkat kelengkapan yang bervariasi...';

    // Populate Lists
    const diagList = document.getElementById('modalDiagnosis');
    if (diagList) diagList.innerHTML = (patient.diagnosis || []).map(d => `<li>${d}</li>`).join('');

    const actionList = document.getElementById('modalActions');
    if (actionList) actionList.innerHTML = (patient.actions || []).map(a => `<li>${a}</li>`).join('');

    const docsContainer = document.getElementById('modalDocs');
    if (docsContainer) docsContainer.innerHTML = (patient.documents || []).map(d => `<span class="tag tag-blue">${d}</span>`).join('');

    // Show modal
    const modal = document.getElementById('analysisModal');
    if (modal) {
        modal.classList.add('visible');
        // Slight delay for animation effect
        setTimeout(() => {
            const container = modal.querySelector('.modal-container');
            if (container) container.classList.add('visible');
        }, 10);
    }

    document.body.style.overflow = 'hidden'; // Prevent background scrolling
}

function closeAnalysisModal() {
    const modal = document.getElementById('analysisModal');
    modal.querySelector('.modal-container').classList.remove('visible');

    setTimeout(() => {
        modal.classList.remove('visible');
        document.body.style.overflow = '';
    }, 300); // Matches CSS transition time
}

function setupModalListeners() {
    const closes = document.querySelectorAll('.close-modal');
    closes.forEach(btn => {
        btn.addEventListener('click', closeAnalysisModal);
    });

    // Close on overlay click
    document.getElementById('analysisModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('analysisModal')) {
            closeAnalysisModal();
        }
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAnalysisModal();
        }
    });
}

/**
 * Helper: Format Date to DD-MM-YYYY
 */
function formatDateIndo(dateStr) {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
}

/**
 * Preview PR (Pekerjaan Rumah) Kunjungan Modal
 */
window.previewPrKunjungan = async function (id) {
    const modal = document.getElementById('globalEditModal');
    const title = document.getElementById('editModalTitle');
    const formContent = document.getElementById('editFormContent');
    const saveBtn = modal.querySelector('.btn-primary');

    title.textContent = 'Pratinjau PR Kelengkapan';
    formContent.innerHTML = `<div class="text-center py-5"><i class="ph ph-spinner ph-spin" style="font-size:2rem;"></i><p>Memproses data PR...</p></div>`;
    modal.classList.add('visible');
    const container = modal.querySelector('.modal-container');
    container.classList.add('modal-xl');
    container.classList.add('visible');

    try {
        const res = await fetchData(`kunjungan.php?id=${id}`);
        const item = Array.isArray(res) ? res.find(r => r.id === id) : res;
        if (!item) throw new Error('Data tidak ditemukan');

        const { html, hasPr } = renderPrContent(item);

        if (!hasPr) {
            formContent.innerHTML = `<div class="alert alert-success">Seluruh dokumen kunjungan ini sudah Lengkap. Tidak ada PR yang perlu cetak.</div>`;
            saveBtn.style.display = 'none';
            return;
        }

        formContent.innerHTML = html;

        // Configure Footer Buttons
        saveBtn.style.display = 'inline-flex';
        saveBtn.innerHTML = '<i class="ph ph-printer"></i> Cetak Sekarang';
        saveBtn.onclick = () => window.printPrKunjungan(item);

    } catch (err) {
        formContent.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
    }
};

/**
 * Shared PR Content Renderer
 * Ensures 1:1 match between Preview and Print
 */
function renderPrContent(item) {
    const prGroups = {};
    const details = item.dokumen_detail || [];

    details.forEach(det => {
        if (det.status_kelengkapan !== 'Lengkap') {
            const namesArr = det.pengisi_tersangka ? smartSplitTersangka(det.pengisi_tersangka) : ['-'];

            let displayName = det.dokumen_name || det.dokumen_id;
            let note = '';
            let isMissing = false;

            if (det.status_kelengkapan === 'Tidak Ada') {
                isMissing = true;
                note = '';
            } else if (det.status_kelengkapan === 'Belum Lengkap') {
                const items = [];
                // Standard checks
                if (det.cek_nama == 0) items.push('Nama Pasien');
                if (det.cek_waktu == 0) items.push('Waktu/Tanggal');
                if (det.cek_terbaca == 0) items.push('Keterbacaan');
                if (det.cek_singkatan == 0) items.push('Singkatan');
                if (det.cek_koreksi == 0) items.push('Cara Koreksi');
                if (det.cek_bagian_kosong == 0) items.push('Bagian Kosong');

                // Detailed authentication checks
                if (det.cek_idt == 0) items.push('ID Tenaga Medis');
                if (det.cek_tdok == 0) items.push('Tandatangan Dokter');
                if (det.cek_tper == 0) items.push('Tandatangan Perawat');
                if (det.cek_tpas == 0) items.push('Tandatangan Pasien');

                if (items.length > 0) {
                    note = 'Belum Lengkap: ' + items.join(', ');
                } else {
                    note = 'Sudah ditandai (Belum Lengkap)';
                }
            }

            namesArr.forEach(name => {
                if (!prGroups[name]) prGroups[name] = [];
                prGroups[name].push({ docName: displayName, note: note, isMissing: isMissing });
            });
        }
    });

    const sortedTersangka = Object.keys(prGroups).sort((a, b) => {
        const isDocA = a.toLowerCase().includes('dr.') || a.toLowerCase().includes('dokter');
        const isDocB = b.toLowerCase().includes('dr.') || b.toLowerCase().includes('dokter');
        const isNurseA = a.toLowerCase().includes('perawat');
        const isNurseB = b.toLowerCase().includes('perawat');

        if (isDocA && !isDocB) return -1;
        if (!isDocA && isDocB) return 1;
        if (isNurseA && !isNurseB) return -1;
        if (!isNurseA && isNurseB) return 1;
        return a.localeCompare(b);
    });

    if (sortedTersangka.length === 0) return { html: '', hasPr: false };

    let html = `
        <div class="pr-outer-wrapper" style="font-family: inherit; font-size: 10pt;">
            <div class="patient-info-banner" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; background: #f8fafc; padding: 8px; border-radius: 6px; margin-bottom: 12px; border: 1px solid #e2e8f0;">
                <div><span style="color: #64748b; font-size: 8pt; display:block; margin-bottom: 1px;">Pasien / RM</span><strong style="font-size: 8pt;">${item.pasien_name || '-'} (${item.pasien_id_real || item.pasien_id || '-'})</strong></div>
                <div><span style="color: #64748b; font-size: 8pt; display:block; margin-bottom: 1px;">Ruang Rawat</span><strong style="font-size: 8pt;">${item.ruangan_name || '-'}</strong></div>
                <div><span style="color: #64748b; font-size: 8pt; display:block; margin-bottom: 1px;">Tgl Keluar</span><strong style="font-size: 8pt;">${formatDateIndo(item.tgl_keluar)}</strong></div>
                <div><span style="color: #64748b; font-size: 8pt; display:block; margin-bottom: 1px;">Dokter DPJP</span><strong style="font-size: 8pt;">${item.dpjp_name || '-'}</strong></div>
            </div>
            
            <div style="font-size: 8pt; font-weight: 700; color: #0f172a; margin-bottom: 8px; padding-left: 2px;">PR Kelengkapan Dokumen :</div>
            
            <div class="pr-grouped-list" style="display: flex; flex-direction: column; gap: 8px;">
                ${sortedTersangka.map(name => `
                    <div class="tersangka-group" style="background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
                        <div class="group-header" style="background: #f8fafc; padding: 4px 10px; border-bottom: 1px solid #e2e8f0;">
                            <span style="color: #334155; font-weight: 700; font-size: 8pt;">${name}</span>
                        </div>
                        <div class="group-content" style="padding: 8px;">
                            ${prGroups[name].map((g, idx) => `
                                <div class="pr-item" style="${idx < prGroups[name].length - 1 ? 'border-bottom: 1px dashed #e2e8f0; margin-bottom: 6px; padding-bottom: 6px;' : ''}">
                                    ${g.isMissing ? `
                                        <div style="color: #1e293b; font-size: 8pt;">Tidak ada : ${g.docName}</div>
                                    ` : `
                                        <div style="font-weight: 700; color: #1e293b; font-size: 8pt; margin-bottom: 2px;">${g.docName}</div>
                                        <div style="color: #ef4444; font-size: 8pt; font-style: italic;">${g.note}</div>
                                    `}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    return { html, hasPr: true };
}

/**
 * Print PR (No new window, uses hidden div for reliability)
 */
window.printPrKunjungan = function (item) {
    if (!item) return;

    try {
        const { html, hasPr } = renderPrContent(item);
        if (!hasPr) return;

        let printSection = document.getElementById('print-section');
        if (!printSection) {
            printSection = document.createElement('div');
            printSection.id = 'print-section';
            document.body.appendChild(printSection);
        }

        // Print-specific wrapper for absolute scaling
        printSection.innerHTML = `
            <style>
                @media print {
                    @page { 
                        size: 105mm 148mm; 
                        margin: 5mm; 
                    }
                    body { 
                        -webkit-print-color-adjust: exact; 
                        margin: 0;
                        padding: 0;
                    }
                    #print-section { 
                        display: block !important; 
                        width: 100%; 
                        font-size: 8pt;
                    }
                    .pr-outer-wrapper {
                        width: 100%;
                    }
                }
            </style>
            <div style="padding: 0; min-height: 100vh;">
                ${html}
            </div>
        `;

        // Wait a tiny bit for render then print
        document.body.classList.add('is-printing-pr');
        setTimeout(() => {
            window.print();
            setTimeout(() => {
                document.body.classList.remove('is-printing-pr');
            }, 500);
        }, 150);

    } catch (err) {
        alert('Gagal cetak: ' + err.message);
    }
};

/**
 * Print a report/dashboard view on A4 paper with a hospital letterhead (kop surat)
 * and a 2-column signature block: the logged-in user, and the configured Kepala Rekam Medis.
 * Reuses the existing @media print A4 rules (styles.css) that already hide the
 * sidebar/topbar/buttons for the active .view-section.
 */
window.printWithLetterhead = async function (reportTitle) {
    const activeView = document.querySelector('.view-section.active');
    if (!activeView) {
        window.print();
        return;
    }

    let userName = '-';
    let userJabatan = '-';
    let kepalaName = '-';
    let kepalaJabatan = 'Kepala Rekam Medis';

    try {
        const [sessionRes, settingsRes] = await Promise.all([
            fetch('api/auth/session.php').then(r => r.json()).catch(() => null),
            fetch('api/settings.php').then(r => r.json()).catch(() => null)
        ]);

        if (sessionRes && sessionRes.isLoggedIn) {
            userName = sessionRes.user.name || '-';
            userJabatan = sessionRes.user.jabatan || '-';
        }
        if (settingsRes && settingsRes.status === 'success') {
            kepalaName = settingsRes.data.kepala_rm_name || '-';
            kepalaJabatan = settingsRes.data.kepala_rm_jabatan || 'Kepala Rekam Medis';
        }
    } catch (err) {
        console.error('Gagal memuat data untuk cetak:', err);
    }

    const printedAt = new Date().toLocaleString('id-ID', {
        day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });

    const header = document.createElement('div');
    header.className = 'print-letterhead';
    header.innerHTML = `
        <div class="print-letterhead-row">
            <img src="img/Logo Edelweiss hospital-01.svg" class="print-letterhead-logo" alt="Logo">
            <div class="print-letterhead-info">
                <h1>EDELWEISS HOSPITAL</h1>
                <p>@edelweisshospital &nbsp;&middot;&nbsp; Call Us: 150-550</p>
            </div>
        </div>
        <hr class="print-letterhead-divider">
        <h2 class="print-report-title">${reportTitle}</h2>
    `;

    const footer = document.createElement('div');
    footer.className = 'print-signature-block';
    footer.innerHTML = `
        <p class="print-printed-at">Dicetak pada: ${printedAt}</p>
        <table class="print-signature-table">
            <tr>
                <td>
                    <p>Dianalisis oleh,</p>
                    <div class="print-signature-space"></div>
                    <p class="print-signature-name">${userName}</p>
                    <p class="print-signature-jabatan">${userJabatan}</p>
                </td>
                <td>
                    <p>Mengetahui,</p>
                    <div class="print-signature-space"></div>
                    <p class="print-signature-name">${kepalaName}</p>
                    <p class="print-signature-jabatan">${kepalaJabatan}</p>
                </td>
            </tr>
        </table>
    `;

    activeView.prepend(header);
    activeView.appendChild(footer);

    const cleanup = () => {
        header.remove();
        footer.remove();
        window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    setTimeout(() => window.print(), 50);
};

/**
 * Smart Split helper for Tersangka
 * Handles names with suffixes/degrees (e.g., "dr. Name, Sp.B, PhD")
 */
function smartSplitTersangka(str) {
    if (!str) return [];
    // Primary split by comma
    const parts = str.split(',').map(s => s.trim()).filter(s => s !== "");
    const merged = [];

    // Common medical/academic suffixes that should be merged with the preceding name
    const suffixPatterns = [
        /^Sp\.?/i, /^Subsp\.?/i, /^K\.?/i, /^M\.?/i, /^S\.?Ked/i, /^S\.?T/i, /^S\.?H/i, /^S\.?I/i, /^S\.?E/i,
        /^Ph\.?D/i, /^M\.?Sc/i, /^M\.?Med/i, /^M\.?Kes/i, /^M\.?H/i, /^M\.?M/i, /^M\.?Ak/i, /^M\.?ARS/i,
        /^FInaCS/i, /^FICS/i, /^FACS/i, /^FINASIM/i, /^FAMS/i, /^FCSI/i, /^FCC/i,
        /^Akp/i, /^Dipl\.?/i, /^Sc/i, /^B\.?E/i, /^Dr\.?\(hc\)/i,
        /^[A-Z]\.?$/i, /^[A-Z]{2,4}\.?$/i, /\(.*?\)/
    ];

    parts.forEach(p => {
        // A suffix is something that matches the patterns AND DOES NOT look like a new name (e.g. doesn't start with dr.)
        const isSuffix = suffixPatterns.some(regex => regex.test(p)) && !p.toLowerCase().startsWith('dr.');

        // If it's a suffix and we have a previous name, merge it
        if (isSuffix && merged.length > 0) {
            merged[merged.length - 1] += ', ' + p;
        } else {
            merged.push(p);
        }
    });

    return merged;
}

/**
 * Theme Switching Logic
 */
function initTheme() {
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('theme') || 'light';

    setTheme(savedTheme);

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            setTheme(newTheme);
        });
    }
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme); // Just in case
    localStorage.setItem('theme', theme);

    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = theme === 'dark' ? 'ph ph-sun' : 'ph ph-moon';
        }

        // Add active class animation if needed
        themeToggle.classList.toggle('is-dark', theme === 'dark');
    }

    // Re-render KLPCM charts if the view is currently active so colors update immediately
    const klpcmView = document.getElementById('view-laporan-klpcm');
    if (klpcmView && klpcmView.classList.contains('active') && typeof initLaporanKLPCM === 'function') {
        initLaporanKLPCM();
    }
}

window.renderDashboardCharts = async function () {
    // Populate dynamic year dropdown
    populateYearDropdown('filterTahunDashboard');

    // 1. Render Table 1: Indikator Review
    const tbodyIndikator = document.getElementById('tbodyIndikator');
    if (!tbodyIndikator) return; // Not on dashboard

    const dashYearStr = document.getElementById('filterTahunDashboard') ? document.getElementById('filterTahunDashboard').value : new Date().getFullYear();
    const filterBulan = document.getElementById('filterBulanDashboard');
    const dashMonthStr = filterBulan ? filterBulan.value : '';
    const lblTahunDashboard = document.getElementById('lblTahunDashboard');
    if (lblTahunDashboard) lblTahunDashboard.textContent = dashYearStr;
    const lblTahunDashboardHead = document.getElementById('lblTahunDashboardHead');
    if (lblTahunDashboardHead) {
        if (dashMonthStr === '') {
            lblTahunDashboardHead.textContent = `KELENGKAPAN TAHUN ${dashYearStr}`;
            lblTahunDashboardHead.colSpan = 12;
        } else {
            lblTahunDashboardHead.textContent = `KELENGKAPAN ${filterBulan.options[filterBulan.selectedIndex].text.toUpperCase()} ${dashYearStr}`;
            lblTahunDashboardHead.colSpan = 1;
        }
    }

    const thRataRata = document.getElementById('thRataRata');
    if (thRataRata) {
        if (dashMonthStr === '') {
            thRataRata.style.display = '';
        } else {
            thRataRata.style.display = 'none';
        }
    }

    // Toggle column visibility
    const monthHeaders = document.querySelectorAll('.table-laporan-kelengkapan thead tr:nth-child(2) th');
    let visibleCols = 2; // Name + 1 month
    monthHeaders.forEach((th, index) => {
        if (dashMonthStr === '' || parseInt(dashMonthStr) === index + 1) {
            th.style.display = '';
        } else {
            th.style.display = 'none';
        }
    });
    if (dashMonthStr === '') visibleCols = 14;

    // Show loading state BEFORE fetching
    tbodyIndikator.innerHTML = `<tr><td colspan="${visibleCols}" class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
        <div class="mt-2 text-muted text-sm">Memuat data indikator...</div>
    </td></tr>`;

    try {
        const res = await fetchData(`dashboard_indikator.php?year=${dashYearStr}&month=${dashMonthStr}`);
        
        if (res && res.data && res.data.length > 0) {
            let html1 = '';
            res.data.forEach(row => {
                html1 += `<tr><td style="text-align: left; font-weight: 600;">${row.name}</td>`;
                row.values.forEach((v, index) => {
                    const cls = v === 100 ? 'text-green-data' : (v === 0 ? 'text-gray-400' : 'text-red-data');
                    if (dashMonthStr === '' || parseInt(dashMonthStr) === index + 1) {
                        html1 += `<td class="${cls}">${v}%</td>`;
                    }
                });
                if (dashMonthStr === '') {
                    const avgCls = row.avg === 100 ? 'text-green-data' : (row.avg === 0 ? 'text-gray-400' : 'text-red-data');
                    html1 += `<td class="${avgCls}" style="font-weight: 700;">${row.avg}%</td>`;
                }
                html1 += `</tr>`;
            });
            tbodyIndikator.innerHTML = html1;
        } else {
            tbodyIndikator.innerHTML = `<tr><td colspan="${dashMonthStr ? 2 : 14}" class="text-center py-4 text-gray-500">Belum ada data dokumen untuk tahun ${dashYearStr}</td></tr>`;
        }
    } catch (e) {
        console.error("Gagal mengambil data indikator:", e);
        tbodyIndikator.innerHTML = `<tr><td colspan="${dashMonthStr ? 3 : 14}" class="text-center py-4 text-red-500">Gagal memuat data dari server</td></tr>`;
    }

    // 2. Setup Charts Default
    if (typeof Chart === 'undefined') return;

    Chart.defaults.font.family = "'Inter', sans-serif";
    const commonOptions = {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { enabled: true }
        },
        scales: {
            x: { grid: { display: false }, beginAtZero: true },
            y: { grid: { display: false }, ticks: { font: { size: 10 } } }
        }
    };

    const createBarChart = (ctxId, labels, data, color) => {
        const ctx = document.getElementById(ctxId);
        if (!ctx) return;

        // Destroy existing chart if it exists
        if (window[ctxId + '_instance']) {
            window[ctxId + '_instance'].destroy();
        }

        window[ctxId + '_instance'] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: color,
                    barThickness: 15
                }]
            },
            options: {
                ...commonOptions,
                plugins: {
                    ...commonOptions.plugins,
                    datalabels: {
                        anchor: 'end',
                        align: 'right',
                        font: { weight: 'bold' }
                    }
                }
            }
        });
    };

    // Fetch dynamic data for the 4 charts
    try {
        const chartRes = await fetchData(`dashboard_charts.php?year=${dashYearStr}&month=${dashMonthStr}`);
        if (chartRes && chartRes.status === 'success' && chartRes.data) {
            const cData = chartRes.data;

            // Chart 1: Resume Medis
            if (cData.resumeMedis) {
                createBarChart('chartResumeMedis', cData.resumeMedis.labels, cData.resumeMedis.data, '#4a90e2');
            }
            
            // Chart 2: Informed Consent
            if (cData.informedConsent) {
                createBarChart('chartInformedConsent', cData.informedConsent.labels, cData.informedConsent.data, '#4a90e2');
            }
            
            // Chart 3: Laporan Anastesi
            if (cData.laporanAnastesi) {
                createBarChart('chartAnastesi', cData.laporanAnastesi.labels, cData.laporanAnastesi.data, '#4a90e2');
            }
            
            // Chart 4: Laporan Operasi
            if (cData.laporanOperasi) {
                createBarChart('chartOperasi', cData.laporanOperasi.labels, cData.laporanOperasi.data, '#4a90e2');
            }
            // Chart 5: Formulir
            if (cData.formulirRekamMedis) {
                createBarChart('chartFormulir', cData.formulirRekamMedis.labels, cData.formulirRekamMedis.data, '#4a90e2');
            }
        }
    } catch (e) {
        console.error("Gagal mengambil data chart:", e);
    }
};

// ===== LAPORAN KELENGKAPAN RESUME MEDIS =====
async function renderKomponenData() {
    const tbodyKomponen = document.getElementById('tbodyKomponen');
    if (!tbodyKomponen) return;

    // Populate dynamic year dropdown
    populateYearDropdown('filterTahunKelengkapan');

    const year = document.getElementById('filterTahunKelengkapan') ? document.getElementById('filterTahunKelengkapan').value : new Date().getFullYear();
    const period = document.getElementById('filterPeriodeKelengkapan') ? document.getElementById('filterPeriodeKelengkapan').value : 'tahunan';

    tbodyKomponen.innerHTML = `<tr><td colspan="${period === 'tahunan' ? 14 : 5}" class="text-center py-4">Memuat data...</td></tr>`;

    try {
        const res = await fetchData(`laporan_klpcm.php?year=${year}`);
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
            for (let m = startMonth; m <= endMonth; m++) {
                const val = mData[m] ? mData[m][key] : 0;
                html += `<td class="col-value">${val}%</td>`;
            }
            return html;
        };

        const getDocTds = (idx) => {
            let html = '';
            for (let m = startMonth; m <= endMonth; m++) {
                const val = mData[m] && mData[m].docs ? mData[m].docs[idx] : 0;
                html += `<td class="col-value">${val}%</td>`;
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
                html2 += `<tr class="group-header"><td colspan="${colSpanGroup}">${row.name}</td></tr>`;
            } else {
                html2 += `<tr>`;
                if (row.no) html2 += `<td class="col-number">${row.no}</td><td>${row.name}</td>`;
                else html2 += `<td></td><td>${row.name}</td>`;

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
        tbodyKomponen.innerHTML = `<tr><td colspan="${period === 'tahunan' ? 14 : 5}" class="text-center text-red-500">Gagal memuat data laporan</td></tr>`;
    }
}

// ===== UTILITIES =====
function populateYearDropdown(selectId) {
    const select = document.getElementById(selectId);
    if (!select || select.dataset.populated) return;

    const currentYear = new Date().getFullYear();
    const startYear = 2025;
    const maxYear = Math.max(startYear, currentYear);
    
    let currentVal = select.value;
    select.innerHTML = '';
    
    for (let year = startYear; year <= maxYear; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = `Tahun ${year}`;
        select.appendChild(option);
    }
    
    // Ensure default to current year if currentVal is not set or valid
    if (currentVal && currentVal >= startYear && currentVal <= maxYear) {
        select.value = currentVal;
    } else {
        select.value = currentYear;
    }
    select.dataset.populated = 'true';
}

// ===== EXPORT =====
window.exportKomponenToExcel = function() {
    const table = document.querySelector('.table-komponen');
    if (!table) {
        Swal.fire('Error', 'Tabel data tidak ditemukan.', 'error');
        return;
    }

    const year = document.getElementById('filterTahunKelengkapan') ? document.getElementById('filterTahunKelengkapan').value : new Date().getFullYear();
    const period = document.getElementById('filterPeriodeKelengkapan') ? document.getElementById('filterPeriodeKelengkapan').value : 'Tahunan';
    
    // Create workbook from table
    const wb = XLSX.utils.table_to_book(table, { sheet: "Laporan" });
    
    // Generate file name
    const fileName = `Laporan_Kelengkapan_Resume_Medis_${period}_${year}.xlsx`;
    
    // Save file
    XLSX.writeFile(wb, fileName);
};