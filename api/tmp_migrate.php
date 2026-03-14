<?php
require_once __DIR__ . '/config/database.php';

try {
    $db = getConnection();
    
    // Create kunjungan_rm
    $sql1 = "CREATE TABLE IF NOT EXISTS kunjungan_rm (
        id VARCHAR(30) PRIMARY KEY,
        pasien_id VARCHAR(15) NOT NULL,
        tgl_masuk DATE NOT NULL,
        tgl_keluar DATE NOT NULL,
        tgl_terima_rm DATETIME NOT NULL,
        status_kasus TEXT,
        ruangan_id VARCHAR(20) NOT NULL,
        keterangan TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_kunjungan_pasien FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_kunjungan_ruangan FOREIGN KEY (ruangan_id) REFERENCES ruangan(id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";
    
    $db->exec($sql1);
    echo "Table kunjungan_rm created successfully.\n";
    
    // Create kelengkapan_dokumen
    $sql2 = "CREATE TABLE IF NOT EXISTS kelengkapan_dokumen (
        id INT AUTO_INCREMENT PRIMARY KEY,
        kunjungan_id VARCHAR(30) NOT NULL,
        dokumen_id VARCHAR(20) NOT NULL,
        status_kelengkapan ENUM('Lengkap', 'Belum Lengkap') NOT NULL,
        pengisi_tersangka VARCHAR(150),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_detail_kunjungan FOREIGN KEY (kunjungan_id) REFERENCES kunjungan_rm(id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_detail_dokumen FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE RESTRICT ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";
    
    $db->exec($sql2);
    echo "Table kelengkapan_dokumen created successfully.\n";
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
