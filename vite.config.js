import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        layanan: fileURLToPath(new URL('./layanan.html', import.meta.url)),
        alurKerja: fileURLToPath(new URL('./alur-kerja.html', import.meta.url)),
        tipeUnit: fileURLToPath(new URL('./tipe-unit.html', import.meta.url)),
        profilDepo: fileURLToPath(new URL('./profil-depo.html', import.meta.url)),
        jurnal: fileURLToPath(new URL('./jurnal.html', import.meta.url)),
        kontak: fileURLToPath(new URL('./kontak.html', import.meta.url)),
      },
    },
  },
});