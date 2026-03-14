<?php
// migrate_all.php
require_once __DIR__ . '/api/config/database.php';

try {
    $db = getConnection();
    $db->exec("SET FOREIGN_KEY_CHECKS = 0;");

    echo "Creating tables...\n";

    $queries = [
        "users" => "CREATE TABLE IF NOT EXISTS `users` (
          `id` int NOT NULL AUTO_INCREMENT,
          `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
          `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          UNIQUE KEY `username` (`username`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "unit" => "CREATE TABLE IF NOT EXISTS `unit` (
          `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
          `deskripsi` text COLLATE utf8mb4_unicode_ci,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "ruangan" => "CREATE TABLE IF NOT EXISTS `ruangan` (
          `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
          `kelas` enum('Suite','VIP','Kelas 1','Kelas 2','Kelas 3','Intensif','Rawat Jalan','Perinatologi','Isolasi','Transit','Lainnya') COLLATE utf8mb4_unicode_ci NOT NULL,
          `kapasitas` int NOT NULL DEFAULT '1',
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "pasien" => "CREATE TABLE IF NOT EXISTS `pasien` (
          `id` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
          `tgl_lahir` date NOT NULL,
          `jk` enum('Laki-laki','Perempuan') COLLATE utf8mb4_unicode_ci NOT NULL,
          `status_pernikahan` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
          `title` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
          `alamat` text COLLATE utf8mb4_unicode_ci,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "dokter" => "CREATE TABLE IF NOT EXISTS `dokter` (
          `id` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
          `spesialis` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "dokumen" => "CREATE TABLE IF NOT EXISTS `dokumen` (
          `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
          `unit_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          KEY `fk_dokumen_unit` (`unit_id`),
          CONSTRAINT `fk_dokumen_unit` FOREIGN KEY (`unit_id`) REFERENCES `unit` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "dokumen_unit_mapping" => "CREATE TABLE IF NOT EXISTS `dokumen_unit_mapping` (
          `dokumen_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `unit_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          PRIMARY KEY (`dokumen_id`,`unit_id`),
          KEY `fk_mapping_unit` (`unit_id`),
          CONSTRAINT `fk_mapping_dokumen` FOREIGN KEY (`dokumen_id`) REFERENCES `dokumen` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
          CONSTRAINT `fk_mapping_unit` FOREIGN KEY (`unit_id`) REFERENCES `unit` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "kunjungan_rm" => "CREATE TABLE IF NOT EXISTS `kunjungan_rm` (
          `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
          `pasien_id` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
          `tgl_masuk` date NOT NULL,
          `tgl_keluar` date NOT NULL,
          `tgl_terima_rm` datetime NOT NULL,
          `status_kasus` text COLLATE utf8mb4_unicode_ci,
          `ruangan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `dpjp_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
          `keterangan` text COLLATE utf8mb4_unicode_ci,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          KEY `fk_kunjungan_pasien` (`pasien_id`),
          KEY `fk_kunjungan_ruangan` (`ruangan_id`),
          CONSTRAINT `fk_kunjungan_pasien` FOREIGN KEY (`pasien_id`) REFERENCES `pasien` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
          CONSTRAINT `fk_kunjungan_ruangan` FOREIGN KEY (`ruangan_id`) REFERENCES `ruangan` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;",

        "kelengkapan_dokumen" => "CREATE TABLE IF NOT EXISTS `kelengkapan_dokumen` (
          `id` int NOT NULL AUTO_INCREMENT,
          `kunjungan_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
          `dokumen_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
          `status_kelengkapan` enum('Lengkap','Belum Lengkap') COLLATE utf8mb4_unicode_ci NOT NULL,
          `cek_waktu` tinyint(1) DEFAULT '1',
          `cek_nama` tinyint(1) DEFAULT '1',
          `cek_terbaca` tinyint(1) DEFAULT '1',
          `cek_singkatan` tinyint(1) DEFAULT '1',
          `cek_koreksi` tinyint(1) DEFAULT '1',
          `cek_bagian_kosong` tinyint(1) DEFAULT '1',
          `pengisi_tersangka` text COLLATE utf8mb4_unicode_ci,
          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
          `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (`id`),
          KEY `fk_detail_kunjungan` (`kunjungan_id`),
          KEY `fk_detail_dokumen` (`dokumen_id`),
          CONSTRAINT `fk_detail_dokumen` FOREIGN KEY (`dokumen_id`) REFERENCES `dokumen` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
          CONSTRAINT `fk_detail_kunjungan` FOREIGN KEY (`kunjungan_id`) REFERENCES `kunjungan_rm` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;"
    ];

    foreach ($queries as $name => $sql) {
        $db->exec($sql);
        echo "Table '$name' checked/created.\n";
    }

    $db->exec("SET FOREIGN_KEY_CHECKS = 1;");
    echo "Migration completed successfully.\n";

} catch (PDOException $e) {
    echo "Migration failed: " . $e->getMessage() . "\n";
    exit(1);
}
?>
