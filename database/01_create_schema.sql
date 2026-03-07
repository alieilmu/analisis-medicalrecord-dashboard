-- Database Schema untuk Medical Dashboard
-- Kompatibel dengan MySQL / MariaDB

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
    unit_id VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_dokumen_unit FOREIGN KEY (unit_id) REFERENCES unit(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Dokter (Relasi dengan Unit)
-- Independen dari tabel Pasien
CREATE TABLE IF NOT EXISTS dokter (
    id VARCHAR(15) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    spesialis VARCHAR(100) NOT NULL,
    unit_id VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_dokter_unit FOREIGN KEY (unit_id) REFERENCES unit(id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
