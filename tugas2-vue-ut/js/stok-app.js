// ============================================================
// stok-app.js — Vue logic untuk halaman Stok Bahan Ajar
// Menggunakan: data, computed, methods, watch
// ============================================================

var app = new Vue({
  el: '#app',

  // =========================================================
  // DATA — semua state/reaktif halaman stok
  // =========================================================
  data: {
    // Data referensi dari dataBahanAjar.js
    upbjjList: upbjjList,
    kategoriList: kategoriList,

    // Data utama stok (salinan dari dummy data)
    stok: JSON.parse(JSON.stringify(stokList)),

    // --- Filter & Sort ---
    filterUpbjj: '',
    filterKategori: '',
    filterReorder: false,
    sortKey: '',

    // --- Form tambah buku baru ---
    showFormTambah: false,
    formBaru: {
      kode: '',
      judul: '',
      kategori: '',
      upbjj: '',
      lokasiRak: '',
      harga: null,
      qty: null,
      safety: null,
      catatanHTML: ''
    },
    formError: {
      kode: '',
      judul: '',
      kategori: '',
      upbjj: '',
      lokasiRak: '',
      harga: '',
      qty: '',
      safety: ''
    },

    // --- Edit inline ---
    editIndex: null,  // index di array stok asli
    editData: {},     // snapshot sementara saat edit

    // --- Notifikasi ---
    notif: {
      show: false,
      type: 'success',
      pesan: ''
    },

    // --- Log Watcher ---
    logAktivitas: []
  },

  // =========================================================
  // COMPUTED — data yang dihitung otomatis, tidak recompute
  //            kecuali dependensinya berubah
  // =========================================================
  computed: {

    // Daftar stok setelah difilter dan diurutkan
    stokFiltered: function () {
      var hasil = this.stok.slice(); // salin array

      // Filter UT Daerah
      if (this.filterUpbjj !== '') {
        hasil = hasil.filter(function (item) {
          return item.upbjj === this.filterUpbjj;
        }.bind(this));
      }

      // Filter Kategori (dependent: hanya aktif jika filterUpbjj dipilih)
      if (this.filterUpbjj !== '' && this.filterKategori !== '') {
        hasil = hasil.filter(function (item) {
          return item.kategori === this.filterKategori;
        }.bind(this));
      }

      // Filter Reorder (qty < safety atau qty = 0)
      if (this.filterReorder) {
        hasil = hasil.filter(function (item) {
          return item.qty < item.safety || item.qty === 0;
        });
      }

      // Sort
      if (this.sortKey === 'judul') {
        hasil.sort(function (a, b) {
          return a.judul.localeCompare(b.judul);
        });
      } else if (this.sortKey === 'qty') {
        hasil.sort(function (a, b) {
          return b.qty - a.qty;
        });
      } else if (this.sortKey === 'harga') {
        hasil.sort(function (a, b) {
          return a.harga - b.harga;
        });
      }

      return hasil;
    },

    // Daftar buku yang perlu reorder (untuk alert di atas)
    daftarReorder: function () {
      return this.stok.filter(function (item) {
        return item.qty < item.safety || item.qty === 0;
      });
    }
  },

  // =========================================================
  // WATCH — memantau perubahan data secara reaktif
  // =========================================================
  watch: {

    // WATCHER 1: Pantau perubahan filter UT Daerah
    // Jika UT Daerah direset, reset juga filter kategori
    filterUpbjj: function (newVal, oldVal) {
      if (newVal === '') {
        this.filterKategori = '';
      }
      this.logAktivitas.unshift(
        '[' + this.waktuSekarang() + '] Filter UT Daerah berubah: "' +
        (oldVal || 'Semua') + '" → "' + (newVal || 'Semua') + '"'
      );
    },

    // WATCHER 2: Pantau perubahan filter Reorder
    filterReorder: function (newVal) {
      this.logAktivitas.unshift(
        '[' + this.waktuSekarang() + '] Filter Reorder: ' +
        (newVal ? 'Aktif — menampilkan stok kritis' : 'Nonaktif')
      );
    },

    // WATCHER 3: Pantau total item stok — beri notif jika kosong
    'stok.length': function (newVal, oldVal) {
      if (newVal > oldVal) {
        this.logAktivitas.unshift(
          '[' + this.waktuSekarang() + '] Buku baru ditambahkan. Total stok: ' + newVal + ' judul.'
        );
      }
    },

    // WATCHER 4: Pantau sort key
    sortKey: function (newVal) {
      if (newVal !== '') {
        this.logAktivitas.unshift(
          '[' + this.waktuSekarang() + '] Urutan berubah: "' + newVal + '"'
        );
      }
    }
  },

  // =========================================================
  // METHODS — fungsi-fungsi yang dipanggil dari template
  // =========================================================
  methods: {

    // Format angka ke format Rupiah
    formatRupiah: function (angka) {
      return 'Rp ' + angka.toLocaleString('id-ID');
    },

    // Ambil timestamp saat ini
    waktuSekarang: function () {
      var now = new Date();
      return now.toLocaleTimeString('id-ID');
    },

    // Reset semua filter ke kondisi awal
    resetFilter: function () {
      this.filterUpbjj = '';
      this.filterKategori = '';
      this.filterReorder = false;
      this.sortKey = '';
      this.logAktivitas.unshift(
        '[' + this.waktuSekarang() + '] Filter direset ke kondisi awal.'
      );
    },

    // Toggle visibilitas form tambah
    toggleFormTambah: function () {
      this.showFormTambah = !this.showFormTambah;
      if (!this.showFormTambah) {
        this.resetFormBaru();
      }
    },

    // Reset form tambah
    resetFormBaru: function () {
      this.formBaru = {
        kode: '', judul: '', kategori: '', upbjj: '',
        lokasiRak: '', harga: null, qty: null, safety: null, catatanHTML: ''
      };
      this.formError = {
        kode: '', judul: '', kategori: '', upbjj: '',
        lokasiRak: '', harga: '', qty: '', safety: ''
      };
    },

    // Validasi form tambah buku
    validasiForm: function () {
      var valid = true;
      var f = this.formBaru;
      var e = this.formError;

      // Reset error
      for (var key in e) { e[key] = ''; }

      if (!f.kode) { e.kode = 'Kode MK wajib diisi.'; valid = false; }
      else if (this.stok.some(function (s) { return s.kode === f.kode; })) {
        e.kode = 'Kode MK sudah ada.'; valid = false;
      }

      if (!f.judul) { e.judul = 'Judul wajib diisi.'; valid = false; }
      if (!f.kategori) { e.kategori = 'Kategori wajib dipilih.'; valid = false; }
      if (!f.upbjj) { e.upbjj = 'UT Daerah wajib dipilih.'; valid = false; }
      if (!f.lokasiRak) { e.lokasiRak = 'Lokasi rak wajib diisi.'; valid = false; }

      if (f.harga === null || f.harga === '') {
        e.harga = 'Harga wajib diisi.'; valid = false;
      } else if (f.harga < 0) {
        e.harga = 'Harga tidak boleh negatif.'; valid = false;
      }

      if (f.qty === null || f.qty === '') {
        e.qty = 'Jumlah stok wajib diisi.'; valid = false;
      } else if (f.qty < 0) {
        e.qty = 'Stok tidak boleh negatif.'; valid = false;
      }

      if (f.safety === null || f.safety === '') {
        e.safety = 'Safety stock wajib diisi.'; valid = false;
      } else if (f.safety < 0) {
        e.safety = 'Safety tidak boleh negatif.'; valid = false;
      }

      return valid;
    },

    // Tambah buku baru ke array stok
    tambahBuku: function () {
      if (!this.validasiForm()) return;

      var bukuBaru = {
        kode:        this.formBaru.kode,
        judul:       this.formBaru.judul,
        kategori:    this.formBaru.kategori,
        upbjj:       this.formBaru.upbjj,
        lokasiRak:   this.formBaru.lokasiRak,
        harga:       this.formBaru.harga,
        qty:         this.formBaru.qty,
        safety:      this.formBaru.safety,
        catatanHTML: this.formBaru.catatanHTML || '-'
      };

      this.stok.push(bukuBaru);
      this.resetFormBaru();
      this.showFormTambah = false;
      this.tampilNotif('success', '✅ Buku "' + bukuBaru.judul + '" berhasil ditambahkan!');
    },

    // Cari index asli di this.stok berdasarkan kode
    getOriginalIndex: function (item) {
      for (var i = 0; i < this.stok.length; i++) {
        if (this.stok[i].kode === item.kode) return i;
      }
      return -1;
    },

    // Mulai mode edit inline untuk satu baris
    mulaiEdit: function (item) {
      this.editIndex = this.getOriginalIndex(item);
      // Salin data saat ini agar bisa di-cancel
      this.editData = {
        qty:    item.qty,
        safety: item.safety
      };
    },

    // Simpan hasil edit
    simpanEdit: function (item) {
      if (this.editData.qty < 0 || this.editData.safety < 0) {
        this.tampilNotif('danger', '❌ Nilai stok dan safety tidak boleh negatif!');
        return;
      }
      var idx = this.getOriginalIndex(item);
      this.stok[idx].qty    = this.editData.qty;
      this.stok[idx].safety = this.editData.safety;

      // Force Vue reaktif pada nested property
      Vue.set(this.stok, idx, Object.assign({}, this.stok[idx]));

      this.editIndex = null;
      this.editData  = {};
      this.tampilNotif('success', '✅ Stok "' + item.judul + '" berhasil diperbarui!');
      this.logAktivitas.unshift(
        '[' + this.waktuSekarang() + '] Edit stok "' + item.judul +
        '": qty=' + this.stok[idx].qty + ', safety=' + this.stok[idx].safety
      );
    },

    // Batal edit
    batalEdit: function () {
      this.editIndex = null;
      this.editData  = {};
    },

    // Tampil notifikasi sementara (3 detik)
    tampilNotif: function (type, pesan) {
      this.notif = { show: true, type: type, pesan: pesan };
      var self = this;
      setTimeout(function () {
        self.notif.show = false;
      }, 3000);
    }
  }
});
