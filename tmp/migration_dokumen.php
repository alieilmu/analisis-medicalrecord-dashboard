<?php
require_once __DIR__ . '/api/config/database.php';
$conn = getConnection();

try {
    // 1. Tambah kolom category jika belum ada
    $checkColumn = $conn->query("SHOW COLUMNS FROM dokumen LIKE 'category'");
    if ($checkColumn->rowCount() == 0) {
        $conn->exec("ALTER TABLE dokumen ADD COLUMN category VARCHAR(50) DEFAULT NULL AFTER unit_id");
        echo "Kolom 'category' berhasil ditambahkan.\n";
    } else {
        echo "Kolom 'category' sudah ada.\n";
    }

    // 2. Reset semua kategori ke NULL dulu biar bersih
    $conn->exec("UPDATE dokumen SET category = NULL");

    // 3. Mapping Wajib
    $wajibIds = ["'RM 2.1'", "'RM 1.4'", "'RM 5.1'", "'RM 5.6'", "'RM 6.1'", "'RM 7.1'", "'RM 10.1'", "'RM 1.5'"];
    $conn->exec("UPDATE dokumen SET category = 'Wajib' WHERE id IN (" . implode(',', $wajibIds) . ")");
    echo "Kategori 'Wajib' diupdate.\n";

    // 4. Mapping Operatif
    $conn->exec("UPDATE dokumen SET category = 'Operatif' WHERE 
        name LIKE '%OPERASI%' OR 
        name LIKE '%ANESTESI%' OR 
        name LIKE '%BEDAH%' OR 
        name LIKE '%PEMBEDAHAN%' OR 
        name LIKE '%IBS%' OR
        id IN ('RM 16.1', 'RM 16.3', 'RM 16.11')");
    echo "Kategori 'Operatif' diupdate.\n";

    // 5. Mapping Intensif
    $conn->exec("UPDATE dokumen SET category = 'Intensif' WHERE 
        name LIKE '%ICU%' OR 
        name LIKE '%NICU%' OR 
        name LIKE '%PICU%' OR 
        name LIKE '%INTENSIF%'");
    echo "Kategori 'Intensif' diupdate.\n";

    // 6. Mapping VK (Persalinan)
    $conn->exec("UPDATE dokumen SET category = 'Persalinan' WHERE 
        name LIKE '%PERSALINAN%' OR 
        name LIKE '%MELAHIRKAN%' OR 
        name LIKE '%VK%' OR 
        name LIKE '%KURETASE%' OR 
        name LIKE '%KEBIDANAN%' OR 
        name LIKE '%ERACS%' OR
        id IN ('RM 1.3', 'RM 17.3', 'RM 15.1', 'RM 9.6', 'RM 5.8')");
    echo "Kategori 'Persalinan' diupdate.\n";

    // 7. Mapping Hemodialisa
    $conn->exec("UPDATE dokumen SET category = 'Hemodialisa' WHERE 
        name LIKE '%HEMODIALISA%' OR 
        name LIKE '%HD%' OR 
        name LIKE '%DIALISIS%'");
    echo "Kategori 'Hemodialisa' diupdate.\n";

    // 8. Mapping Meninggal
    $conn->exec("UPDATE dokumen SET category = 'Meninggal' WHERE 
        name LIKE '%MENINGGAL%' OR 
        name LIKE '%KEMATIAN%' OR 
        name LIKE '%JENAZAH%' OR 
        name LIKE '%PEMULASARAN%'");
    echo "Kategori 'Meninggal' diupdate.\n";

    // 9. Mapping Rujuk
    $conn->exec("UPDATE dokumen SET category = 'Rujuk' WHERE 
        name LIKE '%RUJUK%'");
    echo "Kategori 'Rujuk' diupdate.\n";

    // 10. Mapping Transfusi
    $conn->exec("UPDATE dokumen SET category = 'Transfusi' WHERE 
        name LIKE '%TRANSFUSI%' OR 
        name LIKE '%DARAH%'");
    echo "Kategori 'Transfusi' diupdate.\n";

    // 11. Mapping KLL (Kecelakaan)
    $conn->exec("UPDATE dokumen SET category = 'KLL' WHERE 
        name LIKE '%KRONOLOGIS%' OR 
        name LIKE '%POLISI%' OR 
        name LIKE '%KECELAKAAN%'");
    echo "Kategori 'KLL' diupdate.\n";

    echo "Migrasi Selesai!\n";

} catch (PDOException $e) {
    echo "Gagal: " . $e->getMessage() . "\n";
}
?>
