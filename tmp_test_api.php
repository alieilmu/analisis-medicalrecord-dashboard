<?php
$url = 'http://localhost/medical-dashboard/api/kunjungan.php';
$response = file_get_contents($url);
echo $response;
?>
