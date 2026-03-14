<?php
require_once __DIR__ . '/config/database.php';

try {
    $db = getConnection();
    
    // Add dpjp_name column
    $sql = "ALTER TABLE kunjungan_rm ADD COLUMN dpjp_name VARCHAR(150) NULL AFTER ruangan_id;";
    
    $db->exec($sql);
    echo "Column dpjp_name created successfully.\n";
    
} catch (PDOException $e) {
    if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
        echo "Column already exists.\n";
    } else {
        echo "Error: " . $e->getMessage() . "\n";
    }
}
?>
