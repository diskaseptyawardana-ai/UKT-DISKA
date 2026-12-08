const API_URL = "http://localhost:5000/api";

// Mengambil elemen HTML
const formPeminjaman = document.getElementById("form-peminjaman");
const inputId = document.getElementById("id_peminjaman");
const inputNama = document.getElementById("nama_peminjam");
const inputKelas = document.getElementById("kelas");
const inputAlat = document.getElementById("id_alat");
const inputJumlah = document.getElementById("jumlah");
const inputTanggalKembali = document.getElementById("tanggal_kembali");

const tabelPeminjaman = document.getElementById("tabel-peminjaman");
const tabelAlat = document.getElementById("tabel-alat");

const totalAlat = document.getElementById("total-alat");
const totalPinjam = document.getElementById("total-pinjam");
const totalKembali = document.getElementById("total-kembali");

const pesan = document.getElementById("pesan");
const tombolSimpan = document.getElementById("btn-simpan");
const tombolReset = document.getElementById("btn-reset");

// Menyimpan data dari API
let semuaAlat = [];
let semuaPeminjaman = [];

// Mengamankan teks HTML
function escapeHTML(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[karakter]);
}

// Mengambil data dari respons API
function ambilData(respons) {
    if (Array.isArray(respons)) return respons;
    if (Array.isArray(respons.data)) return respons.data;
    if (Array.isArray(respons.rows)) return respons.rows;
    return [];
}

// Memformat tanggal untuk tampilan tabel
// Menggunakan zona waktu lokal laptop (WIB)
function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (isNaN(date.getTime())) return "-";

    const hari = String(date.getDate()).padStart(2, "0");
    const bulan = String(date.getMonth() + 1).padStart(2, "0");
    const tahun = date.getFullYear();

    return `${hari}-${bulan}-${tahun}`;
}

// Memformat tanggal untuk input HTML
function formatInputTanggal(tanggal) {
    if (!tanggal) return "";

    const date = new Date(tanggal);

    if (isNaN(date.getTime())) return "";

    const tahun = date.getFullYear();
    const bulan = String(date.getMonth() + 1).padStart(2, "0");
    const hari = String(date.getDate()).padStart(2, "0");

    return `${tahun}-${bulan}-${hari}`;
}

// Menampilkan pesan
function tampilkanPesan(teks, berhasil = true) {
    if (!pesan) return;

    pesan.textContent = teks;
    pesan.className = berhasil
        ? "text-green-600 font-medium mt-3"
        : "text-red-600 font-medium mt-3";
}

// Mengambil data alat praktik
async function ambilAlat() {
    try {
        const respons = await fetch(`${API_URL}/alat`);

        if (!respons.ok) {
            throw new Error("Gagal mengambil data alat.");
        }

        const hasil = await respons.json();

        semuaAlat = ambilData(hasil);

        tampilkanPilihanAlat();
        tampilkanTabelAlat();
        tampilkanStatistik();

    } catch (error) {
        console.error("Kesalahan mengambil alat:", error);
        tampilkanPesan(error.message, false);
    }
}

// Mengambil data peminjaman
async function ambilPeminjaman() {
    try {
        const respons = await fetch(`${API_URL}/peminjaman`);

        if (!respons.ok) {
            throw new Error("Gagal mengambil data peminjaman.");
        }

        const hasil = await respons.json();

        semuaPeminjaman = ambilData(hasil);

        tampilkanTabelPeminjaman();
        tampilkanStatistik();

    } catch (error) {
        console.error("Kesalahan mengambil peminjaman:", error);
        tampilkanPesan(error.message, false);
    }
}

// Menampilkan pilihan alat pada form
function tampilkanPilihanAlat() {
    if (!inputAlat) return;

    inputAlat.innerHTML = `
        <option value="">Pilih alat praktik</option>
        ${semuaAlat.map(alat => `
            <option value="${alat.id_alat}">
                ${escapeHTML(alat.nama_alat)}
                (Stok: ${alat.stok})
            </option>
        `).join("")}
    `;
}

// Menampilkan tabel alat praktik
function tampilkanTabelAlat() {
    if (!tabelAlat) return;

    if (semuaAlat.length === 0) {
        tabelAlat.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4">
                    Belum ada data alat praktik.
                </td>
            </tr>
        `;
        return;
    }

    tabelAlat.innerHTML = semuaAlat.map((alat, index) => `
        <tr class="border-b">
            <td class="p-3">${index + 1}</td>

            <td class="p-3 font-medium">
                ${escapeHTML(alat.nama_alat)}
            </td>

            <td class="p-3">
                ${escapeHTML(alat.nama_kategori || "-")}
            </td>

            <td class="p-3">
                ${escapeHTML(alat.kondisi || "-")}
            </td>

            <td class="p-3">${alat.stok ?? 0}</td>

            <td class="p-3">
                ${escapeHTML(alat.lokasi || "-")}
            </td>
        </tr>
    `).join("");
}

// Menampilkan tabel peminjaman
function tampilkanTabelPeminjaman() {
    if (!tabelPeminjaman) return;

    if (semuaPeminjaman.length === 0) {
        tabelPeminjaman.innerHTML = `
            <tr>
                <td colspan="10" class="text-center py-4">
                    Belum ada data peminjaman.
                </td>
            </tr>
        `;
        return;
    }

    tabelPeminjaman.innerHTML = semuaPeminjaman.map((data, index) => `
        <tr class="border-b hover:bg-purple-50">
            <td class="p-3">${index + 1}</td>

            <td class="p-3 font-semibold">
                ${escapeHTML(data.nama_peminjam)}
            </td>

            <td class="p-3">
                ${escapeHTML(data.kelas)}
            </td>

            <td class="p-3">
                ${escapeHTML(data.nama_alat || "-")}
            </td>

            <td class="p-3">${data.jumlah}</td>

            <td class="p-3">
                ${escapeHTML(data.kondisi || "-")}
            </td>

            <td class="p-3">
                ${formatTanggal(data.tanggal_pinjam)}
            </td>

            <td class="p-3">
                ${formatTanggal(data.tanggal_kembali)}
            </td>

            <td class="p-3">
                <span class="px-3 py-1 rounded-full text-sm bg-pink-100 text-pink-700">
                    ${escapeHTML(data.status || "Dipinjam")}
                </span>
            </td>

            <td class="p-3">
                <div class="flex gap-2">
                    <button
                        onclick="editPeminjaman(${data.id_peminjaman})"
                        class="bg-purple-200 text-purple-700 px-3 py-2 rounded-lg hover:bg-purple-300">
                        Edit
                    </button>

                    <button
                        onclick="hapusPeminjaman(${data.id_peminjaman})"
                        class="bg-pink-100 text-pink-700 px-3 py-2 rounded-lg hover:bg-pink-200">
                        Hapus
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

// Menghitung statistik dashboard
function tampilkanStatistik() {
    if (totalAlat) {
        totalAlat.textContent = semuaAlat.length;
    }

    if (totalPinjam) {
        totalPinjam.textContent = semuaPeminjaman.filter(
            data => data.status === "Dipinjam"
        ).length;
    }

    if (totalKembali) {
        totalKembali.textContent = semuaPeminjaman.filter(
            data => data.status === "Dikembalikan"
        ).length;
    }
}

// Menambahkan dan mengedit peminjaman
if (formPeminjaman) {
    formPeminjaman.addEventListener("submit", async function (event) {
        event.preventDefault();

        const id = inputId.value;

        const dataPeminjaman = {
            nama_peminjam: inputNama.value.trim(),
            kelas: inputKelas.value.trim(),
            id_alat: Number(inputAlat.value),
            jumlah: Number(inputJumlah.value),
            tanggal_kembali: inputTanggalKembali.value
        };

        if (
            !dataPeminjaman.nama_peminjam ||
            !dataPeminjaman.kelas ||
            !dataPeminjaman.id_alat ||
            !dataPeminjaman.jumlah ||
            !dataPeminjaman.tanggal_kembali
        ) {
            tampilkanPesan("Semua data wajib diisi!", false);
            return;
        }

        try {
            const respons = await fetch(
                id
                    ? `${API_URL}/peminjaman/${id}`
                    : `${API_URL}/peminjaman`,
                {
                    method: id ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(dataPeminjaman)
                }
            );

            const hasil = await respons.json();

            if (!respons.ok) {
                throw new Error(
                    hasil.message || "Gagal menyimpan peminjaman."
                );
            }

            tampilkanPesan(
                id
                    ? "Data peminjaman berhasil diperbarui!"
                    : "Peminjaman berhasil ditambahkan!"
            );

            formPeminjaman.reset();
            inputId.value = "";
            tombolSimpan.textContent = "+ Simpan Peminjaman";

            await Promise.all([
                ambilAlat(),
                ambilPeminjaman()
            ]);

        } catch (error) {
            console.error(error);
            tampilkanPesan(error.message, false);
        }
    });
}

// Mengisi form saat tombol Edit diklik
window.editPeminjaman = function (id) {
    const data = semuaPeminjaman.find(
        item => Number(item.id_peminjaman) === Number(id)
    );

    if (!data) {
        tampilkanPesan("Data peminjaman tidak ditemukan.", false);
        return;
    }

    inputId.value = data.id_peminjaman;
    inputNama.value = data.nama_peminjam;
    inputKelas.value = data.kelas;
    inputAlat.value = data.id_alat;
    inputJumlah.value = data.jumlah;

    inputTanggalKembali.value = formatInputTanggal(
        data.tanggal_kembali
    );

    tombolSimpan.textContent = "Simpan Perubahan";

    formPeminjaman.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
};

// Menghapus data peminjaman
window.hapusPeminjaman = async function (id) {
    const yakin = confirm(
        "Apakah kamu yakin ingin menghapus peminjaman ini?"
    );

    if (!yakin) return;

    try {
        const respons = await fetch(
            `${API_URL}/peminjaman/${id}`,
            {
                method: "DELETE"
            }
        );

        const hasil = await respons.json();

        if (!respons.ok) {
            throw new Error(
                hasil.message || "Gagal menghapus data."
            );
        }

        tampilkanPesan("Data peminjaman berhasil dihapus!");

        await Promise.all([
            ambilAlat(),
            ambilPeminjaman()
        ]);

    } catch (error) {
        console.error(error);
        tampilkanPesan(error.message, false);
    }
};

// Tombol reset form
if (tombolReset) {
    tombolReset.addEventListener("click", function () {
        formPeminjaman.reset();
        inputId.value = "";
        tombolSimpan.textContent = "+ Simpan Peminjaman";
        tampilkanPesan("");
    });
}

// Menjalankan aplikasi
async function mulaiAplikasi() {
    await Promise.all([
        ambilAlat(),
        ambilPeminjaman()
    ]);
}

mulaiAplikasi();
