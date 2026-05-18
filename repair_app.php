<?php
$file = 'c:\\laragon\\www\\medical-dashboard\\js\\app.js';
$content = file_get_contents($file);

$goodHeader = <<<JAVASCRIPT
const API_BASE_URL = 'api';

// Shared Global Memory & Cache
window.dataCache = {
    unit: null,
    dokter: null,
    dokumen: null,
    ruangan: null,
    master_case: null,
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
        const response = await fetch(`\${API_BASE_URL}/\${endpoint}`);
        if (!response.ok) {
            let errorMsg = `HTTP Error: \${response.status}`;
            try {
                const errorData = await response.json();
                errorMsg = errorData.detail || errorData.error || errorMsg;
            } catch (e) { }
            throw new Error(errorMsg);
        }

        const data = await response.json();

        // 2. Update cache if this is a master data endpoint AND there are no query parameters
        // This prevents specific queries (like ?id=123 or ?categories=Wajib) from overwriting the global list cache.
        if (window.dataCache.hasOwnProperty(cacheKey) && !endpoint.includes('?')) {
            window.dataCache[cacheKey] = data;
            window.dataCache.lastUpdate[cacheKey] = now;
        }

        return data;
    } catch (error) {
        console.error(`Fetch error [\${endpoint}]:`, error);
        throw error;
    }
}

window.initDashboard = function () {
    if (typeof renderDashboardCharts === 'function') renderDashboardCharts();
    
    // 1. Set default dates (Current month)
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];

    const startInput = document.getElementById('filterStartDate');
    const endInput = document.getElementById('filterEndDate');

    if (startInput && endInput) {
        startInput.value = firstDay;
        endInput.value = today;

        // Add listeners for auto-refresh
        startInput.addEventListener('change', updateDashboardData);
        endInput.addEventListener('change', updateDashboardData);
    }
JAVASCRIPT;

// Let's replace everything from the start up to the `// Initialize Sort/Filter State` comment
$pos = strpos($content, '// Initialize Sort/Filter State');
if ($pos !== false) {
    $newContent = $goodHeader . "\n\n    " . substr($content, $pos);
    file_put_contents($file, $newContent);
    echo "Successfully repaired app.js\n";
} else {
    echo "Could not find anchor to repair app.js\n";
}
?>
