-- Data Seeding / Dummy Data untuk Medical Dashboard
-- Harap jalankan file `01_create_schema.sql` terlebih dahulu sebelum menjalankan ini.

-- Menonaktifkan cek foreign key sementara agar seed bisa masuk fleksibel (berguna jika dilakukan reset/truncate)
SET FOREIGN_KEY_CHECKS = 0;

-- Kosongkan tabel sebelum diisi (Opsional, hapus jika tidak diperlukan)
TRUNCATE TABLE dokter;
TRUNCATE TABLE dokumen;
TRUNCATE TABLE pasien;
TRUNCATE TABLE ruangan;
TRUNCATE TABLE unit;

-- 1. Insert Data Unit
INSERT INTO unit (id, name, deskripsi) VALUES
('UNT-001', 'Instalasi Gawat Darurat', 'Penanganan pasien kondisi gawat darurat dan triase awal RS.'),
('UNT-002', 'Poliklinik Rawat Jalan', 'Pelayanan medis spesialis untuk pasien yang tidak memerlukan rawat inap.'),
('UNT-003', 'Instalasi Rawat Inap', 'Perawatan pasien yang membutuhkan observasi dan rawat inap intensif.'),
('UNT-004', 'Rekam Medis', 'Manajemen data pasien, arsip, dan dokumentasi klinis terpadu.'),
('UNT-005', 'Laboratorium Terpadu', 'Pemeriksaan diagnostik spesimen klinis seperti darah dan urine.');

-- 2. Insert Data Ruangan
INSERT INTO ruangan (id, name, kelas, kapasitas) VALUES
('RU-001', 'Mawar 1', 'Kelas 1', 2),
('RU-002', 'Melati VIP', 'VIP', 1),
('RU-003', 'Anggrek 3', 'Kelas 3', 6),
('RU-004', 'ICU Sentral', 'Intensif', 4),
('RU-005', 'Tulip VVIP', 'VVIP', 1);

-- 3. Insert Data Pasien
INSERT INTO pasien (id, name, tgl_lahir, jk, status_pernikahan, title, alamat) VALUES
('01-23-45-67', 'Abdul Ghani', '1985-05-12', 'Laki-laki', 'Sudah Menikah', 'Tn', 'Jl. Merdeka No. 45, Jakarta Selatan'),
('11-22-33-44', 'Siti Aminah', '1992-11-20', 'Perempuan', 'Sudah Menikah', 'Ny', 'Perumahan Asri Blok C2, Depok'),
('99-88-77-66', 'Budi Santoso', '2015-02-28', 'Laki-laki', 'Belum Menikah', 'An', 'Jl. Jend. Sudirman KM 5, Bekasi'),
('55-66-77-88', 'Joko Widodo', '1960-06-21', 'Laki-laki', 'Sudah Menikah', 'Tn', 'Banjarsari, Surakarta'),
('10-10-10-10', 'Rina Nose', '1998-09-09', 'Perempuan', 'Belum Menikah', 'Nn', 'Jl. Braga No. 1, Bandung');

-- 4. Insert Data Dokumen (Membutuhkan unit_id)
INSERT INTO dokumen (id, name, unit_id) VALUES
('DOK-001', 'Formulir Persetujuan Tindakan Medis (Informed Consent)', 'UNT-004'),
('DOK-002', 'Formulir Asesmen Awal Keperawatan IGD', 'UNT-001'),
('DOK-003', 'Surat Rujuk Balik Pasien (PRB)', 'UNT-002'),
('DOK-004', 'Resume Medis Pasien Pulang', 'UNT-004'),
('DOK-005', 'Hasil Pemeriksaan Patologi Klinik', 'UNT-005');

-- 5. Insert Data Dokter (Membutuhkan unit_id dan terpisah dari pasien)
INSERT INTO dokter (id, name, spesialis, unit_id) VALUES
('12345678', 'dr. Andi Kurniawan', 'Penyakit Dalam', 'UNT-002'),
('98765432', 'dr. Sarah Wijaya', 'Anak', 'UNT-002'),
('11112222', 'dr. Kevin Pratama', 'Bedah Umum', 'UNT-003'),
('55554444', 'drg. Rina Amelia', 'Gigi / Umum', 'UNT-002'),
('99001122', 'dr. Budi Santosa', 'Anestesiologi', 'UNT-001');

-- Mengaktifkan kembali cek foreign key
SET FOREIGN_KEY_CHECKS = 1;
