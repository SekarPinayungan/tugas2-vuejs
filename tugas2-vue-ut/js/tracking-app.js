// ============================================================
// tracking-app.js — Vue logic untuk halaman Tracking DO
// Menggunakan: data, computed, methods, watch
// ============================================================

var app = new Vue({
  el: '#app',

  // =========================================================
  // DATA
  // =========================================================
  data: {
    // Referensi dari dataBahanAjar.js
    pengirimanList: pengirimanList,
    paketList:      paketList,
    stokData:       stokList, // untuk lookup nama buku

    // Data tracking — salin dari dummy data
    trackingList: Object.assign({}, trackingData),

    // Penomoran sequence DO (mulai dari jumlah DO yang sudah ada)
    sequenceCounter: Object.keys(trackingData).length + 1,

    // Form input DO baru
    showForm: false,
    formDO: {
      nim:          '',
      nama:         '',
      ekspedisi:    '',
      paketKode:    '',
      tanggalKirim: ''
    },
    formError: {
      nim:          '',
      nama:         '',
      ekspedisi:    '',
      paketKode:    '',
      tanggalKirim: ''
    },

    // Notifikasi
    notif: {
      show:  false,
      type:  'success',
      pesan: ''
    },

    // Log aktivitas
    logAktivitas: []
  },

  // =========================================================
  // COMPUTED
  // =========================================================
  computed: {

    // Hitung otomatis nomor DO berikutnya
    nomorDOBaru: function () {
      var tahun = new Date().getFullYear();
      var seq   = String(this.sequenceCounter).padStart(4, '0');
      return 'DO' + tahun + '-' + seq;
    },

    // Objek paket yang sedang dipilih di form (untuk tampil detail isi)
    paketDipilih: function () {
      if (!this.formDO.paketKode) return null;
      var kode = this.formDO.paketKode;
      for (var i = 0; i < this.paketList.length; i++) {
        if (this.paketList[i].kode === kode) return this.paketList[i];
      }
      return null;
    },

    // Jumlah total DO
    jumlahDO: function () {
      return Object.keys(this.trackingList).length;
    }
  },

  // =========================================================
  // WATCH — minimal 2 watcher
  // =========================================================
  watch: {

    // WATCHER 1: Pantau perubahan paket yang dipilih
    // Ketika paket berubah, log info harga
    'formDO.paketKode': function (newVal, oldVal) {
      if (newVal) {
        var paket = this.paketDipilih;
        this.logAktivitas.unshift(
          '[' + this.waktuSekarang() + '] Paket dipilih: ' +
          newVal + ' — ' + (paket ? this.formatRupiah(paket.harga) : '-')
        );
      }
    },

    // WATCHER 2: Pantau jumlah DO — beri log setiap DO baru dibuat
    jumlahDO: function (newVal, oldVal) {
      if (newVal > oldVal) {
        this.logAktivitas.unshift(
          '[' + this.waktuSekarang() + '] DO baru dibuat! Total DO sekarang: ' + newVal
        );
      }
    },

    // WATCHER 3: Pantau perubahan ekspedisi di form
    'formDO.ekspedisi': function (newVal) {
      if (newVal) {
        this.logAktivitas.unshift(
          '[' + this.waktuSekarang() + '] Ekspedisi dipilih: ' + newVal
        );
      }
    }
  },

  // =========================================================
  // METHODS
  // =========================================================
  methods: {

    // Format angka ke Rupiah
    formatRupiah: function (angka) {
      return 'Rp ' + angka.toLocaleString('id-ID');
    },

    // Timestamp sekarang
    waktuSekarang: function () {
      return new Date().toLocaleTimeString('id-ID');
    },

    // Dapatkan nama buku berdasarkan kode dari stokData
    getNamaBuku: function (kode) {
      for (var i = 0; i < this.stokData.length; i++) {
        if (this.stokData[i].kode === kode) return this.stokData[i].judul;
      }
      return kode; // fallback tampilkan kode jika tidak ditemukan
    },

    // Toggle form tambah DO
    toggleForm: function () {
      this.showForm = !this.showForm;
      if (!this.showForm) this.resetForm();
    },

    // Set tanggal hari ini secara otomatis
    setHariIni: function () {
      var today = new Date();
      var dd    = String(today.getDate()).padStart(2, '0');
      var mm    = String(today.getMonth() + 1).padStart(2, '0');
      var yyyy  = today.getFullYear();
      this.formDO.tanggalKirim = yyyy + '-' + mm + '-' + dd;
    },

    // Reset form
    resetForm: function () {
      this.formDO = {
        nim: '', nama: '', ekspedisi: '', paketKode: '', tanggalKirim: ''
      };
      this.formError = {
        nim: '', nama: '', ekspedisi: '', paketKode: '', tanggalKirim: ''
      };
    },

    // Validasi form DO
    validasiForm: function () {
      var valid = true;
      var f     = this.formDO;
      var e     = this.formError;

      // Reset semua error
      for (var k in e) { e[k] = ''; }

      if (!f.nim) {
        e.nim = 'NIM wajib diisi.'; valid = false;
      } else if (!/^\d{6,12}$/.test(f.nim)) {
        e.nim = 'NIM harus berupa angka 6–12 digit.'; valid = false;
      }

      if (!f.nama) { e.nama = 'Nama penerima wajib diisi.'; valid = false; }
      if (!f.ekspedisi) { e.ekspedisi = 'Ekspedisi wajib dipilih.'; valid = false; }
      if (!f.paketKode) { e.paketKode = 'Paket bahan ajar wajib dipilih.'; valid = false; }
      if (!f.tanggalKirim) { e.tanggalKirim = 'Tanggal kirim wajib diisi.'; valid = false; }

      return valid;
    },

    // Tambah DO baru ke trackingList
    tambahDO: function () {
      if (!this.validasiForm()) return;

      var nomorBaru = this.nomorDOBaru;
      var paket     = this.paketDipilih;
      var waktuNow  = new Date().toISOString().replace('T', ' ').substring(0, 19);

      var doBaru = {
        nim:          this.formDO.nim,
        nama:         this.formDO.nama,
        status:       'Diproses',
        ekspedisi:    this.formDO.ekspedisi,
        tanggalKirim: this.formDO.tanggalKirim,
        paket:        paket ? paket.nama : this.formDO.paketKode,
        total:        paket ? paket.harga : 0,
        perjalanan: [
          {
            waktu:      waktuNow,
            keterangan: 'DO dibuat dan sedang diproses di gudang'
          }
        ]
      };

      // Vue.set agar reaktif pada object
      Vue.set(this.trackingList, nomorBaru, doBaru);

      // Naikkan sequence counter
      this.sequenceCounter++;

      this.resetForm();
      this.showForm = false;
      this.tampilNotif('success', '✅ Delivery Order ' + nomorBaru + ' berhasil dibuat!');
    },

    // Tampil notifikasi sementara
    tampilNotif: function (type, pesan) {
      this.notif = { show: true, type: type, pesan: pesan };
      var self = this;
      setTimeout(function () { self.notif.show = false; }, 3500);
    }
  },

  // =========================================================
  // LIFECYCLE: Set tanggal default saat Vue siap
  // =========================================================
  mounted: function () {
    this.setHariIni();
  }
});
