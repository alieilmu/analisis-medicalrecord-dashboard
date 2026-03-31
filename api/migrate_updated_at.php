<?php
require_once 'db.php';

try {
    $db->exec("ALTER TABLE kunjungan_rm ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");
    echo "Column 'updated_at' added successfully to 'kunjungan_rm'.\n";
} catch (PDOException $e) {
    if ($e->getCode() == '42S21') {
        echo "Column 'updated_at' already exists.\n";
    } else {
        echo "Error: " . $e->getMessage() . "\n";
    }
}
?>
