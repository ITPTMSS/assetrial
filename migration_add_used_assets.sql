-- Migration script untuk menambahkan fitur Used Assets
-- Jalankan script ini jika database sudah ada dan perlu ditambahkan field quantity dan tabel asset_used

-- Tambahkan kolom quantity ke tabel assets jika belum ada
ALTER TABLE assets 
ADD COLUMN IF NOT EXISTS quantity INT DEFAULT 1 AFTER price;

-- Update quantity untuk asset yang sudah ada (set default ke 1 jika null)
UPDATE assets SET quantity = 1 WHERE quantity IS NULL OR quantity = 0;

-- Buat tabel asset_used jika belum ada
CREATE TABLE IF NOT EXISTS asset_used (
    id INT PRIMARY KEY AUTO_INCREMENT,
    asset_id INT NOT NULL,
    used_quantity INT NOT NULL DEFAULT 1,
    used_by VARCHAR(200),
    notes TEXT,
    date_used DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    INDEX idx_asset_id (asset_id)
);
