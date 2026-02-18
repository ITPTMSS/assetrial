<?php
/**
 * Database Configuration for Asset Management System
 * XAMPP Configuration
 */

// Database credentials
define('DB_HOST', 'localhost');
define('DB_NAME', 'asset_management_system');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// PDO options for better security and performance
$pdo_options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
    PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES " . DB_CHARSET
];

// Create PDO connection
try {
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
    $pdo = new PDO($dsn, DB_USER, DB_PASS, $pdo_options);
    
    // Set timezone
    $pdo->exec("SET time_zone = '+07:00'"); // Jakarta timezone
    
} catch (PDOException $e) {
    // Log error and show user-friendly message
    error_log("Database Connection Error: " . $e->getMessage());
    die("Connection failed. Please check your database configuration.");
}

/**
 * Function to get database connection
 * @return PDO
 */
function getDBConnection() {
    global $pdo;
    return $pdo;
}

/**
 * Function to test database connection
 * @return bool
 */
function testConnection() {
    try {
        global $pdo;
        $stmt = $pdo->query("SELECT 1");
        return $stmt !== false;
    } catch (PDOException $e) {
        return false;
    }
}

/**
 * Function to close database connection
 */
function closeConnection() {
    global $pdo;
    $pdo = null;
}
?>