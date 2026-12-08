# Progress Pengembangan Aplikasi Vehigo

Dokumen ini merangkum status pengembangan aplikasi **Vehigo** (`com.vehigo.app`, deep link `vehigo://`) lintas dua platform mobile dengan satu backend **Supabase** bersama.

---

## 1. Ringkasan & Prioritas Proyek

| Platform | Lokasi & Branch | Status | Prioritas |
| :--- | :--- | :--- | :--- |
| **React Native / Expo** | `src/` (`main`) | Dalam penyelesaian akhir | **Utama (100% dulu)** |
| **Flutter / Dart** | `vehigo_flutter/` (`feat/flutter-migration`) | Fondasi & screen utama selesai | **Sekunder (setelah RN 100%)** |
| **Backend & Referensi** | `supabase/migrations/0001..0018`, `docs/FIGMA_SCREEN_MAP.md` | Aktif (115 screen Figma terpetakan) | Tetap (tanpa ubah skema DB) |

---

## 2. Progress React Native / Expo (`src/`)

### Selesai
- **Aset Visual & UI Figma**
  - [x] Generate gambar studio (`promo_ampera_banner.jpg`, `car_default_mpv.jpg`, `mitra_showroom.jpg`) di `assets/figma/`.
  - [x] Sinkronisasi `Onboarding2Screen`, `Onboarding3Screen`, dan `PilihRoleScreen` sesuai Figma.
  - [x] Bottom Tab Bar dark `#30364F` dengan active pill `#FFFFFF` (`RenterTabs`, `OwnerTabs`).
  - [x] Komponen `SkeletonCard` untuk loading state katalog.
- **Katalog, Pencarian & Detail Kendaraan**
  - [x] Foto asli kendaraan dari `vehicle_photos` dengan fallback gambar studio di `RenterHomeScreen` & `SearchResultsScreen`.
  - [x] Badge `360°` dan Trust Badges (`LEPAS KUNCI`, `TANPA DEPOSIT`, `360° VERIFIED`).
  - [x] Modal interaktif **360° View** di `VehicleDetailScreen` lengkap dengan navigasi sudut & thumbnail strip.
  - [x] Pembaruan `BookingGatewayScreen` (badge `DIREKOMENDASIKAN` + template pesan WhatsApp lengkap).
- **Cek Kondisi Kendaraan (Inspeksi) & AI**
  - [x] 6 slot foto wajib **kamera langsung** (`captureAndCompressImage`, tanpa galeri) + preview thumbnail di `InspectionScreen`.
  - [x] Edge Function `supabase/functions/analyze-inspection/index.ts` (Gemini `gemini-2.0-flash` + fallback deterministik).
  - [x] Tampilan temuan AI & estimasi `damageFee` pada Step 2 & 3 inspeksi.
  - [x] Perbaikan alur **"Akhiri Pemakaian"**: update status order (`denda`/`selesai`), invalidate query, dan navigasi langsung ke `RenterOrderDetail` tanpa looping kamera.
  - [x] Perbandingan **Before vs After** + temuan AI di `OwnerOrderDetailScreen`.
- **Chat & Notifikasi**
  - [x] Deduplikasi 1 thread chat per pasangan `(renter_id, mitra_id)` di `src/api/chat.ts`.
  - [x] `markChatRead()` membersihkan seluruh duplikat sibling untuk pasangan yang sama.
  - [x] Polling `useUnreadChatCount` (15 detik) + badge merah (`tabBarBadge`) pada tab Chat Renter & Mitra.
- **Perbaikan Teknis & Stabilitas**
  - [x] Fix collision upload storage dengan `uniqueSuffix` di `src/lib/storage.ts`.
  - [x] Fix `inspections` upsert menjadi select-then-update/insert di `src/api/inspections.ts`.
  - [x] Fix `profiles` RLS (`update().eq('id', user.id)`) di `AuthProvider.tsx`.
  - [x] Fix typing `Deno` di Edge Function & `react-hooks/refs` ESLint di `SkeletonCard.tsx`.

### Verifikasi Akhir React Native (Selesai)
- [x] `src/screens/owner/OwnerChatDetailScreen.tsx`: Banner merah `MODE CHAT DARURAT AKTIF` dirender dari `hasEmergency`.
- [x] `src/screens/renter/ChatDetailScreen.tsx`: Mode chat darurat (`kind: 'emergency'`), banner `✱ MODE CHAT DARURAT AKTIF`, dan modal **Dering Darurat** 5 detik yang memicu panggilan darurat + pesan `emergency`.
- [x] `src/screens/renter/DatePickerScreen.tsx`: Tanpa `vehicleId`, tombol `CARI KENDARAAN` mengarah ke `SearchResults` dengan `{ startDate, endDate }`; dengan `vehicleId` tetap ke `BookingGateway`.
- [x] `src/screens/renter/VehicleDetailScreen.tsx`: Unused import `Car` dihapus.
- [x] `npm run lint` dan `npm run typecheck` lulus dengan **0 error**.

---

## 3. Progress Flutter (`vehigo_flutter/`) — Ditunda hingga RN 100%

### Selesai
- [x] Setup Flutter `3.50.1` / Dart `3.14.0` dengan `package:material_ui/material_ui.dart`.
- [x] Konfigurasi theme (`Manrope`, `AppColors`), `Env`, `Supabase` (`publishableKey`), `AuthNotifier`, dan `GoRouter`.
- [x] `MediaPickerService` (camera-only untuk inspeksi) serta 11 repository terhubung ke Supabase.
- [x] Seluruh screen utama Auth, Renter, Owner, dan Admin (`flutter analyze` 0 issues, `flutter test` 3/3 pass).

### Sisa Pekerjaan
- [ ] Wiring handler Edit/Hapus kendaraan Owner.
- [ ] Upload dokumen verifikasi ke bucket `documents`.
- [ ] Integrasi WhatsApp menggunakan `url_launcher`.
- [ ] Penyelesaian 4 placeholder route yang tersisa.

---

## 4. Aturan Bisnis & Catatan Penting

- **Foto Inspeksi**: Wajib menggunakan **kamera langsung** (tanpa galeri) dan menampilkan preview thumbnail.
- **Dokumen Profil/Verifikasi (KTP, SIM, NIB)**: Diperbolehkan menggunakan kamera atau galeri.
- **Aturan Chat**: Maksimal **1 ruang chat** per pasangan `(renter_id, mitra_id)`.
- **Database**: Tidak mengubah skema `supabase/migrations/`; seluruh fitur menggunakan proyek Supabase yang sudah ada.
