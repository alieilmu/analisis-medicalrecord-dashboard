# Medical Dashboard Documentation

## Deskripsi
Medical Dashboard adalah aplikasi berbasis web yang dirancang untuk mengelola dan memvisualisasikan data rekam medis pasien, data dokter, serta ketersediaan ruangan di fasilitas kesehatan. Aplikasi ini menggunakan arsitektur sederhana namun efisien dengan backend PHP dan frontend Vanilla JavaScript/HTML.

## Fitur Utama
- **Dashboard**: Visualisasi ringkas data medis.
- **Manajemen Pasien**: Input dan pencarian data pasien.
- **Manajemen Dokter**: Pengelolaan data dokter dan spesialisasi.
- **Manajemen Unit & Ruangan**: Monitoring ketersediaan ruang rawat inap.
- **Analisis Dokumen**: Pelacakan kelengkapan dokumen rekam medis.
- **Sistem Login**: Akses aman untuk staf medis.

## Struktur Project
```text
/api/         - Inti logika backend (PHP)
  /config/    - Konfigurasi database
/css/         - File styling (Vanilla CSS)
/database/    - File skema SQL dan script pengisi data (php)
/js/          - Logika frontend (Vanilla JS)
/node_modules/ - Dependensi frontend (jika ada)
index.html    - Halaman utama dashboard
login.html    - Halaman autentikasi
master-*.html - Modul-modul data master (HTML)
package.json  - Definisi project dan skrip
README.md     - Dokumentasi ini
```

## Persyaratan Sistem
- **Web Server**: Apache atau Nginx.
- **PHP**: Versi 8.1 atau yang lebih baru.
- **Database**: MySQL atau MariaDB.
- **Browser**: Modern browser (Chrome, Firefox, Edge, dll).

## Instalasi Lokal (Laragon/XAMPP)
1.  **Clone atau Copy**: Masukkan folder project ke direktori web root Anda (misalnya `C:\laragon\www\` atau `C:\xampp\htdocs\`).
2.  **Database Setup**:
    - Buat database baru bernama `medical_dashboard` di phpMyAdmin atau terminal MySQL.
    - Impor skema dasar dari: `database/01_create_schema.sql`.
    - (Opsional) Jalankan script seeding untuk data awal:
      ```bash
      php database/seed_data.php
      ```
3.  **Akses**: Buka browser dan arahkan ke alamat lokal Anda (misalnya `http://medical-dashboard.test` di Laragon).

## Deployment ke VPS (Ubuntu 22.04)
Untuk detail lengkap mengenai deployment, silakan merujuk pada panduan deployment yang sudah disediakan sebelumnya. Secara garis besar:
1.  Upload file project ke `/var/www/html/medical-dashboard`.
2.  Konfigurasi virtual host di Apache (`/etc/apache2/sites-available/000-default.conf`).
3.  Atur environment variables untuk kredensial database di konfigurasi Apache:
    ```apache
    SetEnv DB_HOST "localhost"
    SetEnv DB_NAME "medical_dashboard"
    SetEnv DB_USER "user_db"
    SetEnv DB_PASS "password_db"
    ```
4.  Pastikan permissions folder diatur ke `www-data`:
    ```bash
    sudo chown -R www-data:www-data /var/www/html/medical-dashboard
    ```

## Akun Demo
- **Username**: `risti`
- **Password**: `241025`

---
*Dokumentasi ini dibuat untuk mempermudah pemeliharaan dan pengoperasian Medical Dashboard.*
