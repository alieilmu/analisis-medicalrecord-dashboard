<?php
require_once 'config/database.php';

try {
    $db = getConnection();

    // Add type column (try-catch because IF NOT EXISTS might not be supported)
    try {
        $db->exec("ALTER TABLE users ADD COLUMN type ENUM('admin', 'petugas', 'Developer') NOT NULL DEFAULT 'petugas'");
        echo "Column 'type' added.\n";
    } catch (PDOException $e) {
        // Ignore error if column already exists
        if (strpos($e->getMessage(), 'Duplicate column name') !== false) {
            echo "Column 'type' already exists.\n";
        } else {
            throw $e;
        }
    }

    // Insert or update admin user
    $username = 'admin';
    $password = password_hash('PasswordAdminRM', PASSWORD_DEFAULT);
    $name = 'System Administrator';
    $type = 'admin';

    $stmt = $db->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->execute([$username]);
    if ($stmt->fetch()) {
        $update = $db->prepare("UPDATE users SET password = ?, type = ?, name = ? WHERE username = ?");
        $update->execute([$password, $type, $name, $username]);
        echo "Admin user updated.\n";
    } else {
        $insert = $db->prepare("INSERT INTO users (username, password, name, type) VALUES (?, ?, ?, ?)");
        $insert->execute([$username, $password, $name, $type]);
        echo "Admin user created.\n";
    }

} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
?>
