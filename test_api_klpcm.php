<?php
// Test API endpoint
$url = 'http://localhost/medical-dashboard/api/laporan_klpcm.php?year=2025';
$response = file_get_contents($url);
echo "RESPONSE:\n";
echo $response;
?>
