-- Database Schema untuk Medical Dashboard
-- Kompatibel dengan MySQL / MariaDB

-- 0. Tabel Users (Auth)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 1. Tabel Unit (Induk, menggantikan Divisi)
CREATE TABLE IF NOT EXISTS unit (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    deskripsi TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Ruangan (Induk)
CREATE TABLE IF NOT EXISTS ruangan (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    kelas ENUM('Suite', 'VIP', 'Kelas 1', 'Kelas 2', 'Kelas 3', 'Intensif', 'Rawat Jalan', 'Perinatologi', 'Isolasi', 'Transit', 'Lainnya') NOT NULL,
    kapasitas INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Pasien (Induk)
-- Menggunakan format rekam medis bebas (sebelumnya XX-XX-XX-XX)
CREATE TABLE IF NOT EXISTS pasien (
    id VARCHAR(15) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    tgl_lahir DATE NOT NULL,
    jk ENUM('Laki-laki', 'Perempuan') NOT NULL,
    status_pernikahan VARCHAR(50),
    title VARCHAR(10),
    alamat TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Dokumen (Relasi dengan Unit)
CREATE TABLE IF NOT EXISTS dokumen (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    unit_id VARCHAR(20), -- Can be NULL if not mapped to a single unit
    category VARCHAR(50) DEFAULT NULL, -- For auto-populate grouping (Wajib, KLL, etc.)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_dokumen_unit FOREIGN KEY (unit_id) REFERENCES unit(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4.1 Tabel Mapping Dokumen ke Unit (Multi-Unit)
CREATE TABLE IF NOT EXISTS dokumen_unit_mapping (
    dokumen_id VARCHAR(20) NOT NULL,
    unit_id VARCHAR(20) NOT NULL,
    PRIMARY KEY (dokumen_id, unit_id),
    CONSTRAINT fk_mapping_dokumen FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_mapping_unit FOREIGN KEY (unit_id) REFERENCES unit(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Dokter (Relasi dengan Unit)
-- Independen dari tabel Pasien
CREATE TABLE IF NOT EXISTS dokter (
    id VARCHAR(15) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    spesialis VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Kunjungan RM (Induk Dokumen Masuk)
CREATE TABLE IF NOT EXISTS kunjungan_rm (
    id VARCHAR(30) PRIMARY KEY,
    pasien_id VARCHAR(15) NOT NULL,
    tgl_masuk DATE NOT NULL,
    tgl_keluar DATE NOT NULL,
    tgl_terima_rm DATETIME NOT NULL,
    status_kasus TEXT, -- Disimpan sebagai JSON array spt ["KLL", "Intensif"]
    ruangan_id VARCHAR(20) NOT NULL,
    dpjp_name VARCHAR(150),
    dokter_terlibat TEXT, -- JSON array of doctors
    petugas_rm VARCHAR(255),
    status_kunjungan VARCHAR(50) DEFAULT 'Baru',
    keterangan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_kunjungan_pasien FOREIGN KEY (pasien_id) REFERENCES pasien(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_kunjungan_ruangan FOREIGN KEY (ruangan_id) REFERENCES ruangan(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Kelengkapan Dokumen (Detail Dokumen Masuk)
CREATE TABLE IF NOT EXISTS kelengkapan_dokumen (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kunjungan_id VARCHAR(30) NOT NULL,
    dokumen_id VARCHAR(20) NOT NULL,
    status_kelengkapan ENUM('Lengkap', 'Belum Lengkap', 'Tidak Ada') NOT NULL DEFAULT 'Belum Lengkap',
    pengisi_tersangka TEXT, -- JSON array of strings
    cek_waktu TINYINT(1) DEFAULT 1,
    cek_nama TINYINT(1) DEFAULT 1,
    cek_terbaca TINYINT(1) DEFAULT 1,
    cek_singkatan TINYINT(1) DEFAULT 1,
    cek_koreksi TINYINT(1) DEFAULT 1,
    cek_bagian_kosong TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_detail_kunjungan FOREIGN KEY (kunjungan_id) REFERENCES kunjungan_rm(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detail_dokumen FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
