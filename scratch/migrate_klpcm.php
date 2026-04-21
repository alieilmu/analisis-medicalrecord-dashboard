<?php
require_once 'api/config/database.php';

try {
    $db = getConnection();
    
    // 1. Create KSM Table
    $db->exec("CREATE TABLE IF NOT EXISTS `ksm` (
      `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
      `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
      PRIMARY KEY (`id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");
    echo "Table ksm created/exists.\n";

    // 2. Add ksm_id to dokter
    try {
        $db->exec("ALTER TABLE `dokter` ADD COLUMN `ksm_id` varchar(20) NULL AFTER `spesialis`;");
        $db->exec("ALTER TABLE `dokter` ADD CONSTRAINT `fk_dokter_ksm` FOREIGN KEY (`ksm_id`) REFERENCES `ksm` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;");
        echo "Column ksm_id added to dokter.\n";
    } catch(PDOException $e) {
        echo "ksm_id might already exist: " . $e->getMessage() . "\n";
    }

    // 3. Add unit_id and dokter_id to kelengkapan_dokumen
    try {
        $db->exec("ALTER TABLE `kelengkapan_dokumen` ADD COLUMN `unit_id` varchar(20) NULL AFTER `pengisi_tersangka`;");
        $db->exec("ALTER TABLE `kelengkapan_dokumen` ADD COLUMN `dokter_id` varchar(15) NULL AFTER `unit_id`;");
        $db->exec("ALTER TABLE `kelengkapan_dokumen` ADD CONSTRAINT `fk_kd_unit` FOREIGN KEY (`unit_id`) REFERENCES `unit` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;");
        $db->exec("ALTER TABLE `kelengkapan_dokumen` ADD CONSTRAINT `fk_kd_dokter` FOREIGN KEY (`dokter_id`) REFERENCES `dokter` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;");
        echo "Columns unit_id and dokter_id added to kelengkapan_dokumen.\n";
    } catch(PDOException $e) {
        echo "unit_id/dokter_id might already exist: " . $e->getMessage() . "\n";
    }

    // 4. Seed some KSM data for testing if empty
    $count = $db->query("SELECT COUNT(*) FROM ksm")->fetchColumn();
    if ($count == 0) {
        $db->exec("INSERT INTO ksm (id, name) VALUES 
            ('KSM_BDH', 'KSM Bedah'),
            ('KSM_PDL', 'KSM Penyakit Dalam'),
            ('KSM_OBG', 'KSM Obgyn'),
            ('KSM_ANK', 'KSM Anak'),
            ('KSM_SARA', 'KSM Saraf')");
        echo "Seeded default KSM data.\n";
    }

} catch (Exception $e) {
    echo "Migration failed: " . $e->getMessage() . "\n";
}
