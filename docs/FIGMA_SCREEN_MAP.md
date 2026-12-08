# Vehigo Figma Export — Complete Screen Mapping & Analysis

Hasil inspeksi seluruh aset di `assets/figma-export/owner_mitra/` (44 PNG) dan `assets/figma-export/penyewa/` (71 PNG).

## Ringkasan Analisa
1. **Total Screen Unik**:
   - **Auth, Onboarding, & Role**: 12 file di `owner_mitra/` (`Logo.png`, `Splash Screen.png`, `Onboarding 1-3.png`, `Login.png`, `Sign Up.png`, `Pilih Role*.png`, `S&K POP UP.png`, `Lengkapi Profil Penyewa 3.png`, `Frame 124.png`).
   - **Owner / Mitra Flow**: 27 screen (`Registrasi Owner Step 1-4` + `Frame 119, 120, 122` untuk Step 5, `Frame 131` Dashboard Empty, `iPhone 17 - 31` Dashboard Active, `28` Add Vehicle, `33-35 & 73` Fleet Tabs, `37, 46, 48-50, 74` Orders Tabs, `44, 51, 52, 71, 75` Order Details, `39` Chat List, `40` Alerts, `76, 77, 79, 84` Chat Room + Emergency Mode + Modals).
   - **Penyewa / Renter Flow**: 50 screen (`iPhone 17 - 1` Home, `2-5 & 88-91` Search & Filter Variants, `6` Vehicle Detail, `7-8` Reviews, `9-10` Date/Month Pickers, `11-13` Partner Detail, `14-20` Chat/Alerts/Emergency, `21-25, 27, 30, 32` Booking & Payment Flow, `41-43, 45, 57, 59-60, 69, 85-87` Orders & Payment Details, `47, 54-56, 58` Inspection & Fine Checkout, `67-68` Rating Flow) + 21 pecahan komponen (`BottomNavBar*.png`, `NavBar*.png`, `Component *.png`, `Loader *.png`, `Background*.png`, `Border.png`, `Margin.png`).
2. **Temuan Penting**:
   - `Frame 124.png` (`Lengkapi Profil - Step 2: Keamanan Akun` untuk Penyewa) terselip di folder `owner_mitra/`.
   - Beberapa frame di `penyewa/` adalah **varian state/scroll** dari screen yang sama (misal `5, 88, 89, 90, 91` = Search Filter Modal; `22 & 87` = Booking Gateway).
   - **Inspeksi (`iPhone 17 - 47.png`)**: Memiliki slot **Foto Kendaraan (`2/5`)** + **Foto Indikator BBM (`0/1`)**, yang wajib kamera langsung (bukan galeri) dengan preview thumbnail.

---

## 1. Pemetaan `owner_mitra/` (Unnamed Frames & Screens)

| Filename | Screen Name (ID / EN) | User Flow / Role | Key UI Elements |
| :--- | :--- | :--- | :--- |
| `Frame 119.png` | Registrasi Owner - Step 5: Informasi Keuangan (Kosong) | Owner Onboarding | Progress 5/5, pilih metode Rekening Bank / E-Wallet, form bank & e-wallet |
| `Frame 120.png` | Registrasi Owner - Step 5: Informasi Keuangan (Bank) | Owner Onboarding | Active Rekening Bank, Ringkasan Konfirmasi (BCA), `SELESAIKAN PENDAFTARAN` |
| `Frame 122.png` | Registrasi Owner - Step 5: Informasi Keuangan (E-Wallet) | Owner Onboarding | Active E-Wallet, Ringkasan Konfirmasi (GoPay), `SELESAIKAN PENDAFTARAN` |
| `Frame 124.png` | Lengkapi Profil - Step 2: Keamanan Akun | Renter Setup *(terselip)* | Progress 2/3, Verifikasi Wajah (selfie+KTP), SIM A/C, Verifikasi Nomor `+62` |
| `Frame 131.png` | Dashboard Owner (Empty State) | Owner Main | Checklist Langkah Persiapan, `+ TAMBAH KENDARAAN`, empty chart |
| `iPhone 17 - 28.png` | Tambah Kendaraan | Owner Fleet | Carousel 360° (`3/5`), Informasi Utama, Spesifikasi, Kondisi, Harga & Fitur |
| `iPhone 17 - 31.png` | Dashboard Owner (Aktif) | Owner Main | Banner notifikasi, KPI Pendapatan & Pesanan, Analisis & Bar Chart |
| `iPhone 17 - 33.png` | Armada Saya - Semua | Owner Fleet | Search, tabs (`Semua`, `Tersedia`, `Disewa`, `Maintenance`), card kendaraan |
| `iPhone 17 - 34.png` | Armada Saya - Tersedia | Owner Fleet | Tab `Tersedia` aktif |
| `iPhone 17 - 35.png` | Armada Saya - Disewa | Owner Fleet | Tab `Disewa` aktif |
| `iPhone 17 - 37.png` | Pesanan Saya - Semua | Owner Orders | Search, status tabs, countdown `11:59:59`, `LIHAT DETAIL →`, chat |
| `iPhone 17 - 39.png` | Daftar Obrolan | Owner Chat | Search obrolan, thread list, online dot, unread badge |
| `iPhone 17 - 40.png` | Notifikasi / Alerts | Owner Alerts | Grouped `HARI INI` / `KEMARIN`, kategori ikon |
| `iPhone 17 - 44.png` | Detail Pesanan - Belum Bayar | Owner Order Detail | `#TRX`, VA BRI, countdown 12 jam, info penyewa + `LIHAT DOKUMEN` |
| `iPhone 17 - 46.png` | Pesanan Saya - Belum Bayar | Owner Orders | Tab `Belum Bayar` aktif |
| `iPhone 17 - 48.png` | Pesanan Saya - Berlangsung | Owner Orders | Tab `Berlangsung` aktif |
| `iPhone 17 - 49.png` | Pesanan Saya - Selesai | Owner Orders | Tab `Selesai` aktif |
| `iPhone 17 - 50.png` | Pesanan Saya - Denda | Owner Orders | Card status `Denda` + `STATUS DENDA: LUNAS` |
| `iPhone 17 - 51.png` | Detail Pesanan - Berlangsung | Owner Order Detail | Live GPS map card (`Lihat Lokasi Detail`, `Navigasi`), rental progress |
| `iPhone 17 - 52.png` | Detail Pesanan - Selesai | Owner Order Detail | Kondisi pengembalian, accordion pemeriksaan, review penyewa |
| `iPhone 17 - 71.png` | Detail Pesanan - Denda | Owner Order Detail | Rincian Denda (`Rp 150.000`), `BATALKAN DENDA`, `HUBUNGI PENYEWA` |
| `iPhone 17 - 73.png` | Armada Saya - Maintenance | Owner Fleet | Tab `Maintenance` aktif |
| `iPhone 17 - 74.png` | Pesanan Saya - Draft WhatsApp | Owner Orders | Status `Draft WhatsApp`, pill `PESANAN VIA: WHATSAPP` |
| `iPhone 17 - 75.png` | Detail Pesanan di WhatsApp | Owner Order Detail | `MENUNGGU KONFIRMASI`, CTA hijau `HUBUNGI PENYEWA VIA WhatsApp` |
| `iPhone 17 - 76.png` | Ruang Obrolan | Owner Chat | Header + sirene darurat + WA, embedded order card, swipe-up darurat |
| `iPhone 17 - 77.png` | Ruang Obrolan - Mode Darurat | Owner Chat | Banner merah `MODE CHAT DARURAT AKTIF` |
| `iPhone 17 - 79.png` | Bottom Sheet Kirim Lampiran | Owner Chat | `GAMBAR`, `KAMERA`, `PRODUK` |
| `iPhone 17 - 84.png` | Bottom Sheet Dering Darurat | Owner Chat | Timer `0.03 / 5.00`, `HENTIKAN DERING` |

---

## 2. Pemetaan `penyewa/` (`iPhone 17 - *.png`)

| Filename | Screen Name (ID / EN) | User Flow | Key UI Elements |
| :--- | :--- | :--- | :--- |
| `iPhone 17 - 1.png` | Beranda / Home | Home | Header lokasi, search + filter, pill tanggal, banner promo, kategori, Top Mitra, Pilihan Terpopuler |
| `iPhone 17 - 2.png` | Penelusuran - Semua | Search | Tab `Semua`, `Kendaraan`, `Mitra`, sponsored banner, kartu mitra + carousel |
| `iPhone 17 - 3.png` | Penelusuran - Kendaraan | Search | Tab `Kendaraan` aktif, list vertikal kendaraan + `PESAN` |
| `iPhone 17 - 4.png` | Penelusuran - Mitra | Search | Tab `Mitra` aktif, rating, jarak, badge `VERIFIED`/`TRUSTED` |
| `iPhone 17 - 5, 88-91.png` | Filter Pencarian (Modal) | Search | Transmisi, Deposit, Metode Sewa, Kursi, Harga, Rating, `RESET` / `TERAPKAN FILTER` |
| `iPhone 17 - 6.png` | Detail Kendaraan | Booking | Galeri + `360° VIEW`, specs, tanggal, kartu mitra, tab `DESKRIPSI`/`S&K`, ulasan, `PESAN SEKARANG` |
| `iPhone 17 - 7, 8.png` | Ulasan & Rating (Mitra / Produk) | Detail | Tab `Review Produk` / `Review Mitra`, skor 4.9 + distribusi, filter bintang |
| `iPhone 17 - 9, 10.png` | Date & Month/Year Picker | Search / Booking | Kalender rentang + wheel picker Bulan/Tahun |
| `iPhone 17 - 11..13.png` | Detail Mitra (Tentang / Kendaraan / Ulasan) | Partner | Statistik mitra, tab `Tentang`/`Kendaraan`/`Ulasan`, peta, `HUBUNGI MITRA` |
| `iPhone 17 - 14.png` | Daftar Obrolan | Chat | Search obrolan, thread list, unread badge |
| `iPhone 17 - 15.png` | Notifikasi / Alerts | Alerts | Grouped `HARI INI` / `KEMARIN`, promo banner |
| `iPhone 17 - 16..20.png` | Ruang Obrolan + Darurat + Lampiran + Dering | Chat | Chat room, mode darurat merah, modal lampiran, modal dering `0.00-5.00` |
| `iPhone 17 - 21.png` | Syarat & Ketentuan | Booking | Kebijakan penyewaan, sticky `LANJUT` |
| `iPhone 17 - 22, 87.png` | Gateway Pemesanan | Booking | Opsi `Pesan melalui Aplikasi` (`DIREKOMENDASIKAN`) vs `WhatsApp` |
| `iPhone 17 - 23, 24.png` | Konfirmasi Identitas (Error / Verified) | Booking | Langkah 1/3, banner merah `SIM Tidak Sesuai` / hijau `Dokumen Terverifikasi` |
| `iPhone 17 - 25, 27, 30.png` | Checkout + Time Pickers | Booking | Ringkasan, waktu ambil/kembali, Metode Sewa, Voucher, Metode Bayar, `BAYAR` |
| `iPhone 17 - 32.png` | Pembayaran VA | Payment | Langkah 3/3, Bank Mandiri, countdown, nomor VA + copy, `SELESAI` |
| `iPhone 17 - 41..43, 57, 60.png` | Daftar Pesanan (Semua / Berlangsung / Belum Bayar / Denda / Selesai) | Orders | Status tabs, countdown, `BAYAR SEKARANG`, `AKHIRI PEMAKAIAN`, `BERI RATING` |
| `iPhone 17 - 45, 59, 69, 85, 86.png` | Rincian Pesanan (Berlangsung / Denda / Selesai / VA / Collapsed) | Orders | Detail unit, timeline, pembayaran, denda, `HUBUNGI MITRA` |
| `iPhone 17 - 47.png` | Pemeriksaan - Cek Kondisi | Inspection | Langkah 1/3, Foto Kendaraan (`2/5`) + Foto Indikator BBM (`0/1`), `CEK KONDISI` |
| `iPhone 17 - 54.png` | Hasil Pemeriksaan | Inspection | Langkah 2/3, accordion BBM/Kerusakan/Kebersihan (`DENDA`/`BAIK`), Total Denda |
| `iPhone 17 - 55.png` | Konfirmasi Hasil Pemeriksaan | Inspection | Langkah 3/3, `SETUJU & BAYAR`, `HUBUNGI MITRA` |
| `iPhone 17 - 56, 58.png` | Checkout & Pembayaran Denda VA | Payment | Langkah 1/2 & 2/2 pembayaran denda |
| `iPhone 17 - 67, 68.png` | Ulasan & Rating (Kendaraan & Mitra) | Review | Langkah 1/2 & 2/2, 5 bintang, chip tag cepat, textarea, `KIRIM & SELESAI` |
