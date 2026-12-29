# Dataset pakaian · 01

Tiga produk berlengan pendek, satu foto hadapan bagi setiap produk. Buka **pratonton.html** selepas mengekstrak ZIP untuk menyemak foto, mask dan titik rujukan. Tiada sambungan Internet diperlukan.

| ID | Pakaian | Foto asal |
| --- | --- | --- |
| tshirt_001 | T-shirt biru navy, leher bulat | 369 × 492 px |
| shirt_002 | Kemeja hitam, kolar berbutang | 600 × 800 px |
| tshirt_003 | T-shirt khaki, leher bulat | 200 × 267 px |

Nama warna ialah anggaran visual. Foto khaki mempunyai resolusi paling rendah. Gambar yang lebih besar daripada penjual akan membantu mengekalkan butiran kain dan jahitan.

## Fail dan pasangan data

Baca **catalog.json** dari folder ini. Semua laluan dalam katalog relatif kepada folder ini. Dalam setiap **metadata.json**, nama fail relatif kepada folder pakaian tersebut.

- **original.png** ialah salinan tepat fail yang dibekalkan. Gunakan bersama **mask.png** untuk mengasingkan pakaian sambil mengekalkan warna dan corak asal. Contohnya, gunakan RGB foto asal dan gunakan mask sebagai saluran alpha.
- **transparent.png** ialah pratonton RGBA janaan OpenAI ImageGen berdasarkan foto asal. Pasangannya ialah **transparent_mask.png**. Bentuk, kedutan, jahitan dan label leher boleh berbeza daripada produk sebenar. Arahan penjanaan disimpan dalam **prompts.txt**. Ketiga-tiga pratonton ini masih mewakili tiga produk yang sama.
- Kedua-dua mask ialah PNG kelabu 8 bit. Putih (255) menandakan pakaian dan hitam (0) menandakan latar. Mask foto asal menggunakan ambang purata RGB mengikut gambar (145, 135 dan 190 mengikut urutan), kemudian ruang tertutup diisi. Bayang rapat di hujung lengan atau kelim mungkin termasuk. Mask pratonton menggunakan alpha ≥ 128.
- **metadata.json** menyimpan kategori, jenis leher, warna dan anotasi berasingan untuk foto asal dan pratonton AI. Nilai null bermakna maklumat belum disahkan.

## Koordinat

Setiap bahagian original dan ai_preview ada sistem koordinat sendiri. Titik (0, 0) berada di bucu kiri atas imej penuh. Nilai x meningkat ke kanan dan y ke bawah. Semua nilai dalam piksel. Left dan right merujuk kepada sisi imej dari sudut pandangan pemerhati.

- bbox_xywh menyimpan x, y, lebar dan tinggi kotak yang merangkumi semua piksel putih. area_px ialah bilangan piksel putih.
- anchors_xy menandakan lapan titik anggaran manual di pangkal leher, hujung bahu, bawah lengan dan hujung bawah badan baju. Titik ini boleh membantu penjajaran visual awal. Jarak piksel tidak menentukan ukuran fizikal atau saiz badan.

## Carta saiz

**size_chart_template.csv** mengandungi satu baris kosong bagi setiap ID. Apabila carta penjual tersedia, gunakan satu baris untuk setiap gabungan ID dan saiz. Isi size_label mengikut nama saiz penjual dan catat sumber di source. Gunakan sentimeter untuk ukuran pakaian siap. Biarkan ruang kosong jika tiada maklumat.

- chest_width_flat_cm ialah jarak dari ketiak ke ketiak apabila baju dibentang rata. chest_circumference_cm ialah lilitan dada penuh pakaian. Pilih medan yang sepadan dengan maksud carta.
- shoulder_width_cm, body_length_cm dan sleeve_length_cm ialah lebar bahu, panjang badan baju dan panjang lengan.
- Jika carta menyatakan ukuran badan pembeli, simpan secara berasingan daripada ukuran pakaian.

Data ini sesuai untuk menguji paparan katalog dan penjajaran awal. Tiada saiz, ukuran sebenar, foto pemakai atau padanan pemakai dengan pakaian dibekalkan. Data ini sahaja belum mencukupi untuk melatih model cuba pakai atau mengesahkan cadangan saiz.
