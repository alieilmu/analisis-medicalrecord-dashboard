-- Data Seeding / Dummy Data untuk Medical Dashboard
-- Harap jalankan file `01_create_schema.sql` terlebih dahulu sebelum menjalankan ini.

-- Menonaktifkan cek foreign key sementara agar seed bisa masuk fleksibel (berguna jika dilakukan reset/truncate)
SET FOREIGN_KEY_CHECKS = 0;

-- Kosongkan tabel sebelum diisi (Opsional, hapus jika tidak diperlukan)
TRUNCATE TABLE dokter;
TRUNCATE TABLE dokumen;
TRUNCATE TABLE pasien;
TRUNCATE TABLE ruangan;
TRUNCATE TABLE divisi;

-- 1. Insert Data Divisi
INSERT INTO divisi (id, name, deskripsi) VALUES
('DIV-001', 'Instalasi Gawat Darurat', 'Penanganan pasien kondisi gawat darurat dan triase awal RS.'),
('DIV-002', 'Poliklinik Rawat Jalan', 'Pelayanan medis spesialis untuk pasien yang tidak memerlukan rawat inap.'),
('DIV-003', 'Instalasi Rawat Inap', 'Perawatan pasien yang membutuhkan observasi dan rawat inap intensif.'),
('DIV-004', 'Rekam Medis', 'Manajemen data pasien, arsip, dan dokumentasi klinis terpadu.'),
('DIV-005', 'Laboratorium Terpadu', 'Pemeriksaan diagnostik spesimen klinis seperti darah dan urine.');

-- 2. Insert Data Ruangan
INSERT INTO ruangan (id, name, kelas, kapasitas) VALUES
('RU-001', 'Mawar 1', 'Kelas 1', 2),
('RU-002', 'Melati VIP', 'VIP', 1),
('RU-003', 'Anggrek 3', 'Kelas 3', 6),
('RU-004', 'ICU Sentral', 'Intensif', 4),
('RU-005', 'Tulip VVIP', 'VVIP', 1);

-- 3. Insert Data Pasien (yang juga mencakup yang akan menjadi Dokter)
INSERT INTO pasien (id, name, tgl_lahir, jk, status_pernikahan, title, is_doctor, alamat) VALUES
('01-23-45-67', 'Abdul Ghani', '1985-05-12', 'Laki-laki', 'Sudah Menikah', 'Tn', false, 'Jl. Merdeka No. 45, Jakarta Selatan'),
('11-22-33-44', 'Siti Aminah', '1992-11-20', 'Perempuan', 'Sudah Menikah', 'Ny', false, 'Perumahan Asri Blok C2, Depok'),
('99-88-77-66', 'Budi Santoso', '2015-02-28', 'Laki-laki', 'Belum Menikah', 'An', false, 'Jl. Jend. Sudirman KM 5, Bekasi'),
('55-66-77-88', 'Joko Widodo', '1960-06-21', 'Laki-laki', 'Sudah Menikah', 'Tn', false, 'Banjarsari, Surakarta'),
('10-10-10-10', 'Rina Nose', '1998-09-09', 'Perempuan', 'Belum Menikah', 'Nn', false, 'Jl. Braga No. 1, Bandung'),
-- Data Pasien Ekstra yang juga dokter
('12-34-56-78', 'Andi Kurniawan', '1980-01-01', 'Laki-laki', 'Sudah Menikah', 'dr', true, 'Jl. Kesembuhan No. 1'),
('98-76-54-32', 'Sarah Wijaya', '1982-02-02', 'Perempuan', 'Sudah Menikah', 'dr', true, 'Jl. Medis No. 2'),
('11-11-22-22', 'Kevin Pratama', '1984-03-03', 'Laki-laki', 'Belum Menikah', 'dr', true, 'Jl. Operasi No. 3'),
('55-55-44-44', 'Rina Amelia', '1986-04-04', 'Perempuan', 'Belum Menikah', 'drg', true, 'Jl. Gigi Sehat No. 4'),
('99-00-11-22', 'Budi Santosa', '1988-05-05', 'Laki-laki', 'Sudah Menikah', 'dr', true, 'Jl. Bius No. 5');

-- 4. Insert Data Dokumen (Membutuhkan divisi_id)
INSERT INTO dokumen (id, name, divisi_id) VALUES
('DOK-001', 'Formulir Persetujuan Tindakan Medis (Informed Consent)', 'DIV-004'),
('DOK-002', 'Formulir Asesmen Awal Keperawatan IGD', 'DIV-001'),
('DOK-003', 'Surat Rujuk Balik Pasien (PRB)', 'DIV-002'),
('DOK-004', 'Resume Medis Pasien Pulang', 'DIV-004'),
('DOK-005', 'Hasil Pemeriksaan Patologi Klinik', 'DIV-005');

-- 5. Insert Data Dokter (Membutuhkan divisi_id dan mereferensi id dari pasien)
INSERT INTO dokter (id, spesialis, divisi_id) VALUES
('12-34-56-78', 'Penyakit Dalam', 'DIV-002'),
('98-76-54-32', 'Anak', 'DIV-002'),
('11-11-22-22', 'Bedah Umum', 'DIV-003'),
('55-55-44-44', 'Gigi / Umum', 'DIV-002'),
('99-00-11-22', 'Anestesiologi', 'DIV-001');

-- Mengaktifkan kembali cek foreign key
SET FOREIGN_KEY_CHECKS = 1;
