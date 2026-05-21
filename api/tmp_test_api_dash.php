<?php
$url = 'http://localhost/medical-dashboard/api/dashboard_indikator.php?year=2026';
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
echo "RESPONSE:\n" . $response;
?>
