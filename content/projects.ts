/**
 * Portfolio items extracted from Laravel app portfolio controller.
 * Source: PortoLanding (app/Http/Controllers/PortfolioController.php)
 * Extraction date: 2026-01-15
 */
import type { PortfolioItem } from './types';

const og = (repo: string) =>
    `https://opengraph.githubassets.com/1/Dimas0824/${repo}`;

export default [
    {
        title: "FloodWatch — Dashboard & Analytics",
        description: "Dashboard IoT pemantauan banjir: Next.js, MQTT, Supabase, peta Leaflet, alert real-time, plus pipeline prediksi HDFS/Spark.",
        tech: ["Next.js 16", "React 19", "TypeScript", "Tailwind 4", "Supabase", "MQTT", "Leaflet"],
        link: "https://github.com/Dimas0824/floodwatch",
        category: "Next.js",
        group: "fisik",
        problem: "Data sensor banjir yang mentah tidak berguna kalau warga dan petugas tidak bisa membacanya dengan cepat.",
        image: og("floodwatch")
    },
    {
        title: "FloodWatch — Simulator Digital Twin",
        description: "Simulator Django peniru firmware FloodWatchV2 tanpa hardware: 7 skenario sensor, threshold dan hysteresis identik, telemetry ke AWS IoT Core.",
        tech: ["Django", "Python", "SQLite", "MQTT", "AWS IoT Core"],
        link: "https://github.com/Dimas0824/SimFLOODWATCHV2",
        category: "Django",
        group: "fisik",
        problem: "Firmware harus diuji, padahal hardware-nya belum tentu siap di meja.",
        image: og("SimFLOODWATCHV2")
    },
    {
        title: "FloodWatch — ESP32 Firmware",
        description: "Firmware ESP32-C6 (PlatformIO): sensor ultrasonik, klasifikasi status AMAN sampai BAHAYA, kontrol servo/relay/buzzer, web UI bawaan.",
        tech: ["ESP32-C6", "C++", "PlatformIO", "FreeRTOS", "OLED", "MQTT"],
        link: "https://github.com/Dimas0824/FloodWatchV2",
        category: "Embedded",
        group: "fisik",
        problem: "Ketinggian air harus terbaca dan ditindaklanjuti di lokasi, bahkan sebelum ada yang membuka dashboard.",
        image: og("FloodWatchV2")
    },
    {
        title: "Invoice & Kwitansi Generator",
        description: "Bikin invoice dan kwitansi dari satu sumber data: preview real-time, cetak PDF, ukuran kertas A5-Legal, warna brand, watermark.",
        tech: ["Next.js", "React", "TypeScript", "Tailwind"],
        link: "https://github.com/Dimas0824/invoicegenerator",
        category: "Next.js",
        group: "uang",
        problem: "Invoice dan kwitansi sering diketik ulang satu per satu, padahal datanya sama.",
        image: og("invoicegenerator")
    },
    {
        title: "PayTo — Sistem Kasir Toko",
        description: "Sistem kasir (POS) untuk toko: transaksi penjualan, pembayaran multi-metode, refund dengan alur approval, dan manajemen stok. Laravel 11 + Inertia/React.",
        tech: ["Laravel 11", "PHP", "Inertia.js", "React 19", "MySQL", "Tailwind 4"],
        link: "https://github.com/Dimas0824/PayTo",
        category: "Laravel 11",
        group: "uang",
        problem: "Penjualan, refund, dan stok gampang tidak sinkron kalau dicatat di tempat yang berbeda.",
        image: og("PayTo")
    },
    {
        title: "MAGNET — Sistem Informasi Magang",
        description: "Sistem informasi manajemen magang berbasis web yang dilengkapi algoritma rekomendasi cerdas untuk penempatan mahasiswa secara optimal. Mengimplementasikan metode ROC dan MULTIMOORA untuk optimasi multi-kriteria, sehingga proses pemetaan peserta magang menjadi lebih objektif dan efisien.",
        tech: ["Laravel 10", "Livewire", "Flux UI", "Livewire Volt", "MySQL"],
        link: "https://github.com/Dimas0824/MAGNET-Magang-Network-And-Tracking",
        category: "Laravel 10",
        group: "orang",
        problem: "Menempatkan mahasiswa magang secara manual rawan subjektif dan makan waktu.",
        image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "IHSG LSTM Forecasting",
        description: "Model deep learning time series forecasting untuk memprediksi pergerakan Indeks Harga Saham Gabungan (IHSG) menggunakan arsitektur LSTM. Model dioptimalkan hingga mencapai akurasi tinggi dengan nilai MAPE 1.33%, dilengkapi pipeline preprocessing, visualisasi hasil, dan evaluasi performa.",
        tech: ["Python", "TensorFlow", "Keras"],
        link: "https://github.com/Dimas0824/IHSG-LSTM_Forecasting",
        category: "Python",
        group: "data",
        problem: "Arah pergerakan IHSG sulit dibaca hanya dari grafik harian.",
        image: "https://images.unsplash.com/photo-161197478985-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "Streamlytics Netflix — User Segmentation",
        description: "Proyek unsupervised machine learning untuk menganalisis dan mengelompokkan perilaku pengguna Netflix berdasarkan data tontonan dan preferensi genre. Menggunakan algoritma K-Means dan DBSCAN untuk menemukan pola tersembunyi yang mendukung strategi rekomendasi konten.",
        tech: ["Python", "Scikit-learn", "Pandas", "NumPy"],
        link: "https://github.com/Dimas0824/streamlytics-netflix",
        category: "Python",
        group: "data",
        problem: "Riwayat tontonan pengguna tidak bercerita apa-apa sebelum polanya dikelompokkan.",
        image: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "DiscipLink — Sistem Informasi Tata Tertib",
        description: "Sistem informasi berbasis web untuk digitalisasi tata tertib dan regulasi kampus di Politeknik Negeri Malang. Berperan sebagai Database Engineer & Administrator, Backend Developer (secondary), serta Project Manager yang memastikan alur kolaborasi dan integrasi fitur berjalan efektif.",
        tech: ["PHP Native", "MySQL", "Git", "Project Management"],
        link: "https://github.com/VarizkyNaldiba/TataTertibMhs",
        category: "PHP Native",
        group: "orang",
        problem: "Pencatatan pelanggaran tata tertib kampus masih tersebar di kertas dan rekap manual.",
        image: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "DiscipLink V2 — Secure MVC Refactor",
        description: "Refactor DiscipLink dengan MVC + Central Router, lalu di-hardening: bcrypt + throttle login, CSRF, capability token terikat sesi (anti-IDOR), CSP, dan error fail-closed. Diverifikasi suite regresi keamanan (63 test) + pentest otomatis Strix — tidak ditemukan vuln yang dapat dieksploitasi.",
        tech: ["PHP Native", "PDO", "MySQL", "MVC", "Security", "Pentest"],
        link: "https://github.com/Dimas0824/TataTertibMhsV2.git",
        category: "Security",
        group: "orang",
        problem: "Kode lama yang sudah jalan belum tentu aman — termasuk kode saya sendiri.",
        image: og("TataTertibMhsV2")
    },
    {
        title: "Oi!Kerjain — Daily Task Scheduler",
        description: "Aplikasi task scheduler harian dengan UI neuromorphic untuk membantu pengguna tetap terorganisir dan konsisten menyelesaikan tugas. Menyediakan manajemen tugas cepat, history 14 hari, serta local notification dengan escalation reminder dan quick actions.",
        tech: ["Flutter", "Dart", "Local Notification", "Task Management", "Neuromorphic UI"],
        link: "https://github.com/Dimas0824/Oi-Kerjain.git",
        category: "Flutter",
        group: "orang",
        problem: "Tugas harian gampang terlewat kalau pengingatnya cuma sekali dan mudah diabaikan.",
        image: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "Sistem Kasir Cafe (CASS)",
        description: "Aplikasi Point of Sale (POS) berbasis Command-Line Interface (CLI) untuk membantu operasional kafe, meliputi manajemen menu, stok inventori, dan laporan penjualan secara terstruktur.",
        tech: ["Java", "CLI"],
        link: "https://github.com/HaikalMuhammadRafli/Sistem-Kasir_kel01",
        category: "Java",
        group: "uang",
        problem: "Operasional kafe tetap butuh menu, stok, dan laporan yang tercatat rapi.",
        image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "Simple TikTok Post Text Mining",
        description: "Analisis sentimen publik terhadap kebijakan pemerintah Indonesia mengenai diskon listrik 50% menggunakan pendekatan lexicon-based sentiment analysis. Melibatkan preprocessing teks dan representasi fitur TF-IDF untuk klasifikasi opini positif dan negatif.",
        tech: ["Python", "Scikit-learn", "NLTK", "TF-IDF", "WordCloud"],
        link: "https://github.com/FarrelAD/Simple-TikTok-Post-Text-Mining",
        category: "Python",
        group: "data",
        problem: "Opini publik soal kebijakan diskon listrik tersebar di ribuan komentar.",
        image: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=1200&q=80"
    },
    {
        title: "Uninformed Search Algorithms Comparison",
        description: "Eksperimen implementasi dan analisis performa berbagai algoritma pencarian uninformed seperti BFS, DFS, UCS, dan DLS. Berfokus pada evaluasi efisiensi dan kompleksitas waktu untuk menemukan solusi pada ruang pencarian tanpa heuristik.",
        tech: ["Python", "Algorithms", "BFS", "DFS", "UCS", "DLS"],
        link: "https://github.com/FarrelAD/Uninformed-Search-Algorithms-Comparison",
        category: "Algorithms",
        group: "data",
        problem: "Memilih algoritma pencarian tanpa membandingkannya cuma tebak-tebakan.",
        image: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=80"
    }
] as PortfolioItem[];
