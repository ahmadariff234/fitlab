# FitLab

Untuk Windows dengan Python 3.10 atau lebih baharu, klik dua kali **Mula FitLab.bat**, atau buka folder dalam VS Code dan jalankan `python main.py`. Jika pelayar tidak terbuka, gunakan alamat yang tertera dalam terminal. Hentikan dengan Ctrl+C dalam terminal tersebut. Tiada pip, npm atau sambungan internet diperlukan.

## Fail

- dist/dataset/sizes.csv mengandungi 18 baris ukuran baju rekaan untuk demo. Semua ukuran dalam cm. Nilai ini belum disahkan oleh penjual. Lilitan baju ialah dua kali lebar dada rata.
- dist/dataset/catalog.json dan folder bagi setiap baju mengandungi foto dan anotasi asal. Tekstur luar disampel daripada transparent.png janaan AI. Fail README.md di situ menerangkan set imej asal.
- dist/size.mjs memilih lilitan baju paling dekat dengan lilitan badan ditambah ruang 6 cm (kemas), 12 cm (biasa) atau 20 cm (longgar). Toleransi demo ialah 4 cm. Jika seri, saiz lebih besar dipilih. Tiada ukuran yang disimpan selepas muat semula.
- Untuk menguji dengan carta penjual, gantikan ukuran dalam sizes.csv mengikut ID dan label saiz. Pastikan medan angka menggunakan titik perpuluhan dan satu baris bagi setiap saiz, diisih dari kecil ke besar. Kekalkan saiz M sebagai asas skala. Paparan tetap dilabel contoh sehingga data dan kaedah disahkan.
- Tab 3D menyokong seretan berulang, peluncur 0–360°, butang Depan dan Belakang, serta putaran automatik. Bahagian belakang menggunakan anggaran fabrik polos kerana tiada foto belakang.
- Kamera menilai sehingga dua pose, mengutamakan pemakai berhampiran tengah dan mengekalkan sasaran mengikut kedudukan dan skala. Tekan dada pada video untuk memilih atau mencari semula pemakai. Identiti wajah tidak disimpan atau digunakan untuk memilih pemakai. Apabila bacaan hilang, pose terakhir dikekalkan sehingga 450 ms.
- Pusing perlahan supaya bahu serta pinggul kekal dalam bingkai. Arah bertukar secara automatik. Tekan Arah untuk kitar antara Auto, Depan dan Belakang jika orientasi tersilap. Laras baju membolehkan perubahan lebar, panjang dan ketinggian. Nilai negatif pada Naik / turun mengangkat baju.
- dist/body.mjs menggunakan mercu tanda MediaPipe Pose serta anggaran kedalaman. dist/mesh.mjs membina keratan elips untuk badan dan dua lengan 3D mengikut bahu, pinggul dan siku. dist/render.mjs menggunakan penimbal kedalaman dan teduhan geometri supaya corak asal tidak disalin ke permukaan model. Model pengasingan pakaian berjalan berasingan dalam mask-worker.js.
- Ini anggaran daripada gambar depan. Bahagian sisi dan belakang direka mengikut bentuk model. Tiada simulasi fizik kain, ukuran badan automatik atau pemadaman penuh pakaian lama. Tangan, rambut dan kolar boleh bertindih ketika bergerak pantas atau berpusing jauh. Baju asas polos dan cahaya sekata membantu.
- dist/vendor/outfit.tflite ialah model MediaPipe Selfie Multiclass 256x256 (Google, https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite).
- dist/vendor menyertakan MediaPipe Tasks Vision 0.10.22-rc.20250304 (Google, https://www.npmjs.com/package/@mediapipe/tasks-vision) dan Pose Landmarker Lite float16 v1 (https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task). Lesen Apache 2.0 disertakan.

Gunakan Chrome atau Edge. Tekan Kamera dan benarkan akses jika ingin mencuba. Kamera dimatikan apabila tab disembunyikan atau apabila bertukar ke Produk. Video kekal dalam pelayar. Pelayan hanya menerima sambungan komputer ini.

