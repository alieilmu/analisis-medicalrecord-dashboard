/**
 * app.js
 * Main logic for interactions and data rendering
 */

document.addEventListener('DOMContentLoaded', () => {
    initDashboard();
});

function initDashboard() {
    // 1. Set current date
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDateDisplay').textContent = new Date().toLocaleDateString('id-ID', dateOptions);

    // 2. Format input RM setup
    if (typeof setupInputFormatting === 'function') {
        setupInputFormatting();
    }

    // 2. Populate stats
    document.getElementById('statTotalVisits').textContent = statData.totalVisits;
    document.getElementById('statAnalyzed').textContent = statData.analyzed;
    document.getElementById('statPending').textContent = statData.pending;
    document.getElementById('statReview').textContent = statData.reviewNeeded;

    // 3. Render table
    renderTable(mockPatients);

    // 4. Modal listeners
    setupModalListeners();

    // 5. Setup SPA Navigation
    setupNavigation();

    // 6. Initialize Theme
    initTheme();
}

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
        'view-master-kunjungan': typeof initMasterKunjungan === 'function' ? initMasterKunjungan : null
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

function renderTable(data) {
    const tbody = document.getElementById('patientTableBody');
    tbody.innerHTML = '';

    data.forEach(patient => {
        const tr = document.createElement('tr');

        // Documents as small tags
        const docsHtml = patient.documents.map(d => `<span class="tag">${d}</span>`).join(' ');

        tr.innerHTML = `
            <td class="font-medium text-dark">${patient.id}</td>
            <td>
                <div class="patient-name-cell">
                    <div class="avatar-sm">${patient.name.charAt(0)}</div>
                    <span class="font-semibold">${patient.name}</span>
                </div>
            </td>
            <td class="text-sm">${patient.timeIn}</td>
            <td class="doc-tags">${docsHtml}</td>
            <td>${getStatusBadge(patient.status)}</td>
            <td>${getRiskBadge(patient.riskLevel)}</td>
            <td>
                <button class="btn btn-primary is-small btn-view-detail" data-id="${patient.id}">
                    Lihat Hasil
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    // Event delegation for "Lihat Hasil" buttons
    tbody.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-view-detail');
        if (btn) {
            const patientId = btn.getAttribute('data-id');
            openAnalysisModal(patientId);
        }
    });
}

function openAnalysisModal(patientId) {
    const patient = mockPatients.find(p => p.id === patientId);
    if (!patient) return;

    // Populate modal
    document.getElementById('modalPatientName').textContent = patient.name;
    document.getElementById('modalRM').textContent = patient.id;
    document.getElementById('modalDate').textContent = `${new Date().toLocaleDateString('id-ID')} ${patient.timeIn}`;

    document.getElementById('modalAiSummary').textContent = patient.aiSummary;

    // Populate Lists
    const diagList = document.getElementById('modalDiagnosis');
    diagList.innerHTML = patient.diagnosis.map(d => `<li>${d}</li>`).join('');

    const actionList = document.getElementById('modalActions');
    actionList.innerHTML = patient.actions.map(a => `<li>${a}</li>`).join('');

    const docsContainer = document.getElementById('modalDocs');
    docsContainer.innerHTML = patient.documents.map(d => `<span class="tag tag-blue">${d}</span>`).join('');

    // Show modal
    const modal = document.getElementById('analysisModal');
    modal.classList.add('visible');

    // Slight delay for animation effect
    setTimeout(() => {
        modal.querySelector('.modal-container').classList.add('visible');
    }, 10);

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
}
