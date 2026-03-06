/**
 * mockData.js
 * Dummy data for the inpatient medical records dashboard
 */

const mockPatients = [
    {
        id: "RM-2023-08912",
        name: "Siti Aminah",
        timeIn: "08:15 AM",
        documents: ["IGD", "Lab Darah", "Rontgen Dada"],
        status: "Selesai", // Selesai, Menunggu, Perlu Tinjauan
        riskLevel: "Tinggi", // Tinggi, Sedang, Rendah
        aiSummary: "Pasien masuk dengan keluhan sesak napas akut. Hasil lab menunjukkan leukositosis. Rontgen mendukung diagnosis Pneumonia. Disarankan pemberian antibiotik IV dan pemantauan saturasi oksigen berskala.",
        diagnosis: ["Pneumonia Komunitas", "Hipertensi Grade 1"],
        actions: ["Oksigen 3L/menit", "Injeksi Ceftriaxone 1g/12jam", "Observasi ketat TTV tiap 4 jam"]
    },
    {
        id: "RM-2023-08913",
        name: "Ahmad Dahlan",
        timeIn: "09:30 AM",
        documents: ["IGD", "EKG"],
        status: "Perlu Tinjauan",
        riskLevel: "Tinggi",
        aiSummary: "Pasien mengeluh nyeri dada sebelah kiri menjalar ke punggung. EKG menunjukkan ST elevasi di V2-V4. Analisis dokumen menyarankan aktivasi protokol SKA segera.",
        diagnosis: ["Suspect STEMI Anteroseptal"],
        actions: ["Konsul Spesialis Jantung (CITO)", "Loading dose Aspilet 160mg", "Persiapan rujukan Cath Lab jika perlu"]
    },
    {
        id: "RM-2023-08914",
        name: "Budi Santoso",
        timeIn: "10:05 AM",
        documents: ["Surat Rujukan", "Rekam Perawat"],
        status: "Menunggu",
        riskLevel: "Sedang",
        aiSummary: "Dokumen sedang diproses. Ekstraksi entitas medis sedang berlangsung...",
        diagnosis: ["-"],
        actions: ["-"]
    },
    {
        id: "RM-2023-08915",
        name: "Lina Marlina",
        timeIn: "11:20 AM",
        documents: ["Poli Dalam", "Lab Rutin"],
        status: "Selesai",
        riskLevel: "Rendah",
        aiSummary: "Pasien kontrol rutin Diabetes Mellitus Tipe 2. Hasil GDS 145 mg/dL. Fungsi ginjal dalam batas normal. Obat oral dapat dilanjutkan tanpa penyesuaian dosis.",
        diagnosis: ["Diabetes Mellitus Tipe 2 Terkontrol"],
        actions: ["Lanjutkan Metformin 500mg 2x1", "Edukasi diet DM", "Kontrol 1 bulan lagi"]
    },
    {
        id: "RM-2023-08916",
        name: "Dewi Lestari",
        timeIn: "11:45 AM",
        documents: ["IGD", "USG Abdomen", "Lab Darah"],
        status: "Selesai",
        riskLevel: "Sedang",
        aiSummary: "Pasien datang dengan nyeri perut kanan bawah disertai demam. USG menunjukkan appendicitis akut tak berkomplikasi. Rekomendasi persiapan operasi sito bedah umum.",
        diagnosis: ["Appendicitis Akut"],
        actions: ["Puasakan pasien", "Pasang IV Line (RL 20 tpm)", "Konsul Bedah Umum", "Injeksi Ketorolac 30mg k/p nyeri"]
    }
];

// Stats summary data
const statData = {
    totalVisits: 24,
    analyzed: 18,
    pending: 4,
    reviewNeeded: 2
};
