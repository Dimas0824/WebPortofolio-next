/**
 * Portfolio items extracted from Laravel app portfolio controller.
 * Source: PortoLanding (app/Http/Controllers/PortfolioController.php)
 * Extraction date: 2026-01-15
 * `image` sengaja kosong: isi dengan path screenshot asli (mis. /media/projects/payto.webp) bila sudah ada.
 */
import type { PortfolioItem } from './types';

export default [
    {
        title: "FloodWatch — Dashboard & Analytics",
        short: "FloodWatch",
        tagline: "Pemantauan banjir",
        groups: ["web", "iot", "db"],
        preview: "flood",
        description: "Dashboard IoT pemantauan banjir: Next.js, MQTT, Supabase, peta Leaflet, alert real-time, plus pipeline prediksi HDFS/Spark.",
        tech: ["Next.js 16", "React 19", "TypeScript", "Tailwind 4", "Supabase", "MQTT", "Leaflet"],
        link: "https://github.com/Dimas0824/floodwatch",
        category: "Next.js"
    },
    {
        title: "FloodWatch — Simulator Digital Twin",
        short: "FloodWatch Sim",
        tagline: "Digital twin sensor banjir",
        groups: ["iot", "web"],
        description: "Simulator Django peniru firmware FloodWatchV2 tanpa hardware: 7 skenario sensor, threshold dan hysteresis identik, telemetry ke AWS IoT Core.",
        tech: ["Django", "Python", "SQLite", "MQTT", "AWS IoT Core"],
        link: "https://github.com/Dimas0824/SimFLOODWATCHV2",
        category: "Django"
    },
    {
        title: "FloodWatch — ESP32 Firmware",
        short: "FloodWatch ESP32",
        tagline: "Firmware sensor banjir",
        groups: ["iot"],
        description: "Firmware ESP32-C6 (PlatformIO): sensor ultrasonik, klasifikasi status AMAN sampai BAHAYA, kontrol servo/relay/buzzer, web UI bawaan.",
        tech: ["ESP32-C6", "C++", "PlatformIO", "FreeRTOS", "OLED", "MQTT"],
        link: "https://github.com/Dimas0824/FloodWatchV2",
        category: "Embedded"
    },
    {
        title: "Invoice & Kwitansi Generator",
        short: "Invoice Generator",
        tagline: "Invoice & kwitansi instan",
        groups: ["web"],
        description: "Bikin invoice dan kwitansi dari satu sumber data: preview real-time, cetak PDF, ukuran kertas A5-Legal, warna brand, watermark.",
        tech: ["Next.js", "React", "TypeScript", "Tailwind"],
        link: "https://github.com/Dimas0824/invoicegenerator",
        category: "Next.js"
    },
    {
        title: "PayTo — Sistem Kasir Toko",
        short: "PayTo",
        tagline: "Sistem kasir toko",
        groups: ["web", "db"],
        preview: "pos",
        description: "Sistem kasir (POS) untuk toko: transaksi penjualan, pembayaran multi-metode, refund dengan alur approval, dan manajemen stok. Laravel 11 + Inertia/React.",
        tech: ["Laravel 11", "PHP", "Inertia.js", "React 19", "MySQL", "Tailwind 4"],
        link: "https://github.com/Dimas0824/PayTo",
        category: "Laravel 11"
    },
    {
        title: "MAGNET — Sistem Informasi Magang",
        short: "MAGNET",
        tagline: "Rekomendasi magang",
        groups: ["web", "db", "ai"],
        preview: "magnet",
        description: "Sistem informasi manajemen magang berbasis web yang dilengkapi algoritma rekomendasi cerdas untuk penempatan mahasiswa secara optimal. Mengimplementasikan metode ROC dan MULTIMOORA untuk optimasi multi-kriteria, sehingga proses pemetaan peserta magang menjadi lebih objektif dan efisien.",
        tech: ["Laravel 10", "Livewire", "Flux UI", "Livewire Volt", "MySQL"],
        link: "https://github.com/Dimas0824/MAGNET-Magang-Network-And-Tracking",
        category: "Laravel 10"
    },
    {
        title: "IHSG LSTM Forecasting",
        short: "IHSG Forecast",
        tagline: "Prediksi IHSG dengan LSTM",
        groups: ["ai"],
        description: "Model deep learning time series forecasting untuk memprediksi pergerakan Indeks Harga Saham Gabungan (IHSG) menggunakan arsitektur LSTM. Model dioptimalkan hingga mencapai akurasi tinggi dengan nilai MAPE 1.33%, dilengkapi pipeline preprocessing, visualisasi hasil, dan evaluasi performa.",
        tech: ["Python", "TensorFlow", "Keras"],
        link: "https://github.com/Dimas0824/IHSG-LSTM_Forecasting",
        category: "Python"
    },
    {
        title: "Streamlytics Netflix — User Segmentation",
        short: "Streamlytics",
        tagline: "Segmentasi pengguna",
        groups: ["ai"],
        description: "Proyek unsupervised machine learning untuk menganalisis dan mengelompokkan perilaku pengguna Netflix berdasarkan data tontonan dan preferensi genre. Menggunakan algoritma K-Means dan DBSCAN untuk menemukan pola tersembunyi yang mendukung strategi rekomendasi konten.",
        tech: ["Python", "Scikit-learn", "Pandas", "NumPy"],
        link: "https://github.com/Dimas0824/streamlytics-netflix",
        category: "Python"
    },
    {
        title: "DiscipLink — Sistem Informasi Tata Tertib",
        short: "DiscipLink",
        tagline: "Tata tertib kampus",
        groups: ["web", "db"],
        description: "Sistem informasi berbasis web untuk digitalisasi tata tertib dan regulasi kampus di Politeknik Negeri Malang. Berperan sebagai Database Engineer & Administrator, Backend Developer (secondary), serta Project Manager yang memastikan alur kolaborasi dan integrasi fitur berjalan efektif.",
        tech: ["PHP Native", "MySQL", "Git", "Project Management"],
        link: "https://github.com/VarizkyNaldiba/TataTertibMhs",
        category: "PHP Native"
    },
    {
        title: "DiscipLink V2 — Secure MVC Refactor",
        short: "DiscipLink V2",
        tagline: "Refactor aman + pentest",
        groups: ["web", "db"],
        description: "Refactor DiscipLink dengan MVC + Central Router, lalu di-hardening: bcrypt + throttle login, CSRF, capability token terikat sesi (anti-IDOR), CSP, dan error fail-closed. Diverifikasi suite regresi keamanan (63 test) + pentest otomatis Strix — tidak ditemukan vuln yang dapat dieksploitasi.",
        tech: ["PHP Native", "PDO", "MySQL", "MVC", "Security", "Pentest"],
        link: "https://github.com/Dimas0824/TataTertibMhsV2.git",
        category: "Security"
    },
    {
        title: "Oi!Kerjain — Daily Task Scheduler",
        short: "Oi!Kerjain",
        tagline: "Penjadwal tugas harian",
        groups: [],
        description: "Aplikasi task scheduler harian dengan UI neuromorphic untuk membantu pengguna tetap terorganisir dan konsisten menyelesaikan tugas. Menyediakan manajemen tugas cepat, history 14 hari, serta local notification dengan escalation reminder dan quick actions.",
        tech: ["Flutter", "Dart", "Local Notification", "Task Management", "Neuromorphic UI"],
        link: "https://github.com/Dimas0824/Oi-Kerjain.git",
        category: "Flutter"
    },
    {
        title: "Sistem Kasir Cafe (CASS)",
        short: "CASS",
        tagline: "Kasir kafe berbasis CLI",
        groups: ["db"],
        description: "Aplikasi Point of Sale (POS) berbasis Command-Line Interface (CLI) untuk membantu operasional kafe, meliputi manajemen menu, stok inventori, dan laporan penjualan secara terstruktur.",
        tech: ["Java", "CLI"],
        link: "https://github.com/HaikalMuhammadRafli/Sistem-Kasir_kel01",
        category: "Java"
    },
    {
        title: "Simple TikTok Post Text Mining",
        short: "TikTok Text Mining",
        tagline: "Analisis sentimen",
        groups: ["ai"],
        description: "Analisis sentimen publik terhadap kebijakan pemerintah Indonesia mengenai diskon listrik 50% menggunakan pendekatan lexicon-based sentiment analysis. Melibatkan preprocessing teks dan representasi fitur TF-IDF untuk klasifikasi opini positif dan negatif.",
        tech: ["Python", "Scikit-learn", "NLTK", "TF-IDF", "WordCloud"],
        link: "https://github.com/FarrelAD/Simple-TikTok-Post-Text-Mining",
        category: "Python"
    },
    {
        title: "Uninformed Search Algorithms Comparison",
        short: "Uninformed Search",
        tagline: "Perbandingan algoritma",
        groups: ["ai"],
        description: "Eksperimen implementasi dan analisis performa berbagai algoritma pencarian uninformed seperti BFS, DFS, UCS, dan DLS. Berfokus pada evaluasi efisiensi dan kompleksitas waktu untuk menemukan solusi pada ruang pencarian tanpa heuristik.",
        tech: ["Python", "Algorithms", "BFS", "DFS", "UCS", "DLS"],
        link: "https://github.com/FarrelAD/Uninformed-Search-Algorithms-Comparison",
        category: "Algorithms"
    }
] as PortfolioItem[];
