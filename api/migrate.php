<?php
require_once __DIR__ . '/config/database.php';
$db = getConnection();

echo "Running Migration...\n";
try {
    $db->exec("ALTER TABLE kunjungan_rm ADD COLUMN petugas_rm VARCHAR(255) NULL");
    echo "Added petugas_rm column.\n";
} catch (Exception $e) {
    echo "petugas_rm column might already exist: " . $e->getMessage() . "\n";
}

try {
    $db->exec("ALTER TABLE kunjungan_rm ADD COLUMN status_kunjungan VARCHAR(50) DEFAULT 'Baru'");
    echo "Added status_kunjungan column.\n";
} catch (Exception $e) {
    echo "status_kunjungan column might already exist: " . $e->getMessage() . "\n";
}

echo "Migration done.";
?>
