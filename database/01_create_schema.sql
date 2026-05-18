-- Database Schema untuk Medical Dashboard
-- Unified from Local Dump (HeidiSQL)

-- 1. Tabel Users (Auth)
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Unit (Induk)
CREATE TABLE IF NOT EXISTS `unit` (
  `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `deskripsi` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Ruangan (Induk)
CREATE TABLE IF NOT EXISTS `ruangan` (
  `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kelas` enum('Suite','VIP','Kelas 1','Kelas 2','Kelas 3','Intensif','Rawat Jalan','Perinatologi','Isolasi','Transit','Lainnya') COLLATE utf8mb4_unicode_ci NOT NULL,
  `kapasitas` int NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Pasien (Induk)
CREATE TABLE IF NOT EXISTS `pasien` (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4.1 Tabel Master Case (Kasus Khusus)
CREATE TABLE IF NOT EXISTS `master_case` (
  `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Dokumen
CREATE TABLE IF NOT EXISTS `dokumen` (
  `id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `case_id` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_dokumen_unit` (`unit_id`),
  KEY `fk_dokumen_case` (`case_id`),
  CONSTRAINT `fk_dokumen_unit` FOREIGN KEY (`unit_id`) REFERENCES `unit` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_dokumen_case` FOREIGN KEY (`case_id`) REFERENCES `master_case` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5.1 Tabel Mapping Dokumen ke Unit (Multi-Unit)
CREATE TABLE IF NOT EXISTS `dokumen_unit_mapping` (
  `dokumen_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`dokumen_id`,`unit_id`),
  KEY `fk_mapping_unit` (`unit_id`),
  CONSTRAINT `fk_mapping_dokumen` FOREIGN KEY (`dokumen_id`) REFERENCES `dokumen` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mapping_unit` FOREIGN KEY (`unit_id`) REFERENCES `unit` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Dokter
CREATE TABLE IF NOT EXISTS `dokter` (
  `id` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `spesialis` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Kunjungan RM
CREATE TABLE IF NOT EXISTS `kunjungan_rm` (
  `id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pasien_id` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tgl_masuk` date NOT NULL,
  `tgl_keluar` date NOT NULL,
  `tgl_terima_rm` datetime NOT NULL,
  `status_kasus` text COLLATE utf8mb4_unicode_ci,
  `ruangan_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dpjp_name` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dokter_terlibat` text COLLATE utf8mb4_unicode_ci,
  `petugas_rm` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status_kunjungan` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Baru',
  `keterangan` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_kunjungan_pasien` (`pasien_id`),
  KEY `fk_kunjungan_ruangan` (`ruangan_id`),
  CONSTRAINT `fk_kunjungan_pasien` FOREIGN KEY (`pasien_id`) REFERENCES `pasien` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_kunjungan_ruangan` FOREIGN KEY (`ruangan_id`) REFERENCES `ruangan` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Kelengkapan Dokumen
CREATE TABLE IF NOT EXISTS `kelengkapan_dokumen` (
  `id` int NOT NULL AUTO_INCREMENT,
  `kunjungan_id` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dokumen_id` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status_kelengkapan` enum('Lengkap','Belum Lengkap','Tidak Ada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Belum Lengkap',
  `pengisi_tersangka` text COLLATE utf8mb4_unicode_ci,
  `cek_idt` tinyint(1) DEFAULT '1',
  `cek_waktu` tinyint(1) DEFAULT '1',
  `cek_nama` tinyint(1) DEFAULT '1',
  `cek_tdok` tinyint(1) DEFAULT '1',
  `cek_tper` tinyint(1) DEFAULT '1',
  `cek_tpas` tinyint(1) DEFAULT '1',
  `cek_terbaca` tinyint(1) DEFAULT '1',
  `cek_singkatan` tinyint(1) DEFAULT '1',
  `cek_koreksi` tinyint(1) DEFAULT '1',
  `cek_bagian_kosong` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_detail_kunjungan` (`kunjungan_id`),
  KEY `fk_detail_dokumen` (`dokumen_id`),
  CONSTRAINT `fk_detail_dokumen` FOREIGN KEY (`dokumen_id`) REFERENCES `dokumen` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_detail_kunjungan` FOREIGN KEY (`kunjungan_id`) REFERENCES `kunjungan_rm` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
