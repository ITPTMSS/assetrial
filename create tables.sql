-- Tabel users
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE,
    password VARCHAR(255),
    role VARCHAR(50),
    department VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel departments
CREATE TABLE departments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100),
    description TEXT
);

-- Tabel assets
CREATE TABLE assets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(50) UNIQUE,
    name VARCHAR(200),
    category VARCHAR(50),
    description TEXT,
    price DECIMAL(15,2),
    quantity INT DEFAULT 1,
    department VARCHAR(100),
    status ENUM('Available', 'Assigned', 'Maintenance'),
    purchase_date DATE,
    assigned_to VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel asset_used untuk tracking asset yang sedang digunakan
CREATE TABLE asset_used (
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

-- Insert default data
INSERT INTO users (username, password, role, department) VALUES ('adminmss', 'admin123', 'Super Admin', 'IT');
INSERT INTO departments (name) VALUES ('HRD'), ('IT'), ('Operations'), ('Finance'), ('Procurement'), ('Business Development');