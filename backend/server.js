
// ======================================
// IMPORT PACKAGE
// ======================================

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
require("dotenv").config();

const app = express();
const PORT = 5000;


// ======================================
// MIDDLEWARE
// ======================================

app.use(cors());
app.use(express.json());


// ======================================
// KONEKSI DATABASE POSTGRESQL
// ======================================

const pool = new Pool({
    user: process.env.DB_USER || "postgres",
    host: process.env.DB_HOST || "localhost",
    database: process.env.DB_NAME || "db_peminjaman_alat",
    password: process.env.DB_PASSWORD || "",
    port: Number(process.env.DB_PORT) || 5432
});


// ======================================
// CEK KONEKSI DATABASE
// ======================================

pool.connect()
    .then(client => {
        console.log("Database PostgreSQL berhasil terhubung!");
        client.release();
    })
    .catch(error => {
        console.error("Koneksi database gagal:", error.message);
    });


// ======================================
// ROUTE UTAMA
// ======================================

app.get("/", (req, res) => {
    res.json({
        message: "Backend Sistem Peminjaman Alat Berhasil Berjalan!"
    });
});


// ======================================
// API DATA KATEGORI
// ======================================

app.get("/api/kategori", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM kategori_alat ORDER BY id_kategori"
        );

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// ======================================
// API DATA ALAT
// ======================================

app.get("/api/alat", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                a.id_alat,
                a.nama_alat,
                a.kondisi,
                a.stok,
                a.lokasi,
                a.id_kategori,
                k.nama_kategori
            FROM alat a
            LEFT JOIN kategori_alat k
                ON a.id_kategori = k.id_kategori
            ORDER BY a.id_alat ASC
        `);

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// ======================================
// API DETAIL ALAT
// ======================================

app.get("/api/alat/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM alat WHERE id_alat = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Alat tidak ditemukan"
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// ======================================
// API DATA PEMINJAMAN
// ======================================

app.get("/api/peminjaman", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.id_peminjaman,
                p.id_alat,
                p.nama_peminjam,
                p.kelas,
                p.tanggal_pinjam,
                p.tanggal_kembali,
                p.jumlah,
                p.status,
                a.nama_alat,
                a.kondisi
            FROM peminjaman p
            JOIN alat a
                ON p.id_alat = a.id_alat
            ORDER BY p.id_peminjaman DESC
        `);

        res.json(result.rows);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


// ======================================
// API TAMBAH PEMINJAMAN
// ======================================

app.post("/api/peminjaman", async (req, res) => {
    try {
        const {
            nama_peminjam,
            kelas,
            id_alat,
            jumlah,
            tanggal_kembali
        } = req.body;

        if (
            !nama_peminjam ||
            !kelas ||
            !id_alat ||
            !jumlah ||
            !tanggal_kembali
        ) {
            return res.status(400).json({
                message: "Semua data peminjaman wajib diisi!"
            });
        }

        if (!Number.isInteger(Number(jumlah)) || Number(jumlah) <= 0) {
            return res.status(400).json({
                message: "Jumlah pinjam harus berupa angka positif!"
            });
        }

        const result = await pool.query(`
            INSERT INTO peminjaman
            (
                id_alat,
                nama_peminjam,
                kelas,
                tanggal_kembali,
                jumlah
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `, [
            id_alat,
            nama_peminjam.trim(),
            kelas.trim(),
            tanggal_kembali,
            Number(jumlah)
        ]);

        res.status(201).json({
            message: "Peminjaman berhasil ditambahkan!",
            data: result.rows[0]
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});


// ======================================
// API EDIT PEMINJAMAN
// ======================================

app.put("/api/peminjaman/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { id } = req.params;

        const {
            nama_peminjam,
            kelas,
            id_alat,
            jumlah,
            tanggal_kembali
        } = req.body;

        if (
            !nama_peminjam ||
            !kelas ||
            !id_alat ||
            !jumlah ||
            !tanggal_kembali
        ) {
            throw new Error("Semua data peminjaman wajib diisi!");
        }

        if (!Number.isInteger(Number(jumlah)) || Number(jumlah) <= 0) {
            throw new Error("Jumlah pinjam harus berupa angka positif!");
        }

        // Ambil data peminjaman lama
        const lama = await client.query(`
            SELECT p.*, a.stok
            FROM peminjaman p
            JOIN alat a ON p.id_alat = a.id_alat
            WHERE p.id_peminjaman = $1
            FOR UPDATE OF p, a
        `, [id]);

        if (lama.rows.length === 0) {
            throw new Error("Data peminjaman tidak ditemukan!");
        }

        const dataLama = lama.rows[0];

        const alatBaru = await client.query(`
            SELECT * FROM alat
            WHERE id_alat = $1
            FOR UPDATE
        `, [id_alat]);

        if (alatBaru.rows.length === 0) {
            throw new Error("Alat tidak ditemukan!");
        }

        const stokBaru = Number(alatBaru.rows[0].stok);
        const jumlahBaru = Number(jumlah);

        // Sesuaikan stok jika transaksi masih dipinjam
        if (dataLama.status === "Dipinjam") {

            if (Number(dataLama.id_alat) === Number(id_alat)) {

                const selisih = jumlahBaru - Number(dataLama.jumlah);

                if (selisih > 0 && stokBaru < selisih) {
                    throw new Error("Stok alat tidak mencukupi!");
                }

                if (selisih !== 0) {
                    await client.query(`
                        UPDATE alat
                        SET stok = stok - $1
                        WHERE id_alat = $2
                    `, [selisih, id_alat]);
                }

            } else {

                // Kembalikan stok alat lama
                await client.query(`
                    UPDATE alat
                    SET stok = stok + $1
                    WHERE id_alat = $2
                `, [dataLama.jumlah, dataLama.id_alat]);

                // Periksa stok alat baru
                if (stokBaru < jumlahBaru) {
                    throw new Error("Stok alat baru tidak mencukupi!");
                }

                // Kurangi stok alat baru
                await client.query(`
                    UPDATE alat
                    SET stok = stok - $1
                    WHERE id_alat = $2
                `, [jumlahBaru, id_alat]);
            }
        }

        // Perbarui data peminjaman
        const result = await client.query(`
            UPDATE peminjaman
            SET
                id_alat = $1,
                nama_peminjam = $2,
                kelas = $3,
                tanggal_kembali = $4,
                jumlah = $5
            WHERE id_peminjaman = $6
            RETURNING *
        `, [
            id_alat,
            nama_peminjam.trim(),
            kelas.trim(),
            tanggal_kembali,
            jumlahBaru,
            id
        ]);

        await client.query("COMMIT");

        res.json({
            message: "Data peminjaman berhasil diperbarui!",
            data: result.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");

        res.status(400).json({
            message: error.message
        });

    } finally {
        client.release();
    }
});


// ======================================
// API HAPUS PEMINJAMAN
// ======================================

app.delete("/api/peminjaman/:id", async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { id } = req.params;

        const data = await client.query(`
            SELECT p.*, a.stok
            FROM peminjaman p
            JOIN alat a ON p.id_alat = a.id_alat
            WHERE p.id_peminjaman = $1
            FOR UPDATE OF p, a
        `, [id]);

        if (data.rows.length === 0) {
            throw new Error("Data peminjaman tidak ditemukan!");
        }

        const peminjaman = data.rows[0];

        // Jika masih dipinjam, kembalikan stok
        if (peminjaman.status === "Dipinjam") {
            await client.query(`
                UPDATE alat
                SET stok = stok + $1
                WHERE id_alat = $2
            `, [
                peminjaman.jumlah,
                peminjaman.id_alat
            ]);
        }

        await client.query(`
            DELETE FROM peminjaman
            WHERE id_peminjaman = $1
        `, [id]);

        await client.query("COMMIT");

        res.json({
            message: "Data peminjaman berhasil dihapus!"
        });

    } catch (error) {
        await client.query("ROLLBACK");

        res.status(400).json({
            message: error.message
        });

    } finally {
        client.release();
    }
});


// ======================================
// MENJALANKAN SERVER
// ======================================

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
