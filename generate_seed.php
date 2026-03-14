<?php
require_once 'api/config/database.php';
$db = getConnection();

$tables = ['users', 'unit', 'ruangan', 'pasien', 'dokumen', 'dokter', 'dokumen_unit_mapping', 'kunjungan_rm', 'kelengkapan_dokumen'];

$output = "<?php\nrequire_once __DIR__ . '/config/database.php';\n\n";
$output .= "\$db = getConnection();\n";
$output .= "\$db->exec('SET FOREIGN_KEY_CHECKS = 0');\n\n";

foreach ($tables as $table) {
    $output .= "// Seeding table: $table\n";
    $output .= "\$db->exec('TRUNCATE TABLE $table');\n";
    
    $stmt = $db->query("SELECT * FROM $table");
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($rows)) {
        $output .= "// No data for $table\n\n";
        continue;
    }
    
    $columns = array_keys($rows[0]);
    $colList = implode(', ', $columns);
    
    foreach ($rows as $row) {
        $values = [];
        foreach ($row as $val) {
            if ($val === null) {
                $values[] = "NULL";
            } else {
                $values[] = $db->quote($val);
            }
        }
        $valList = implode(', ', $values);
        $output .= "\$db->exec(\"INSERT INTO $table ($colList) VALUES ($valList)\");\n";
    }
    $output .= "\n";
}

$output .= "\$db->exec('SET FOREIGN_KEY_CHECKS = 1');\n";
$output .= "echo \"Database seeded successfully!\\n\";\n";
$output .= "?>\n";

file_put_contents('api/seed_data.php', $output);
echo "api/seed_data.php generated.\n";
?>
