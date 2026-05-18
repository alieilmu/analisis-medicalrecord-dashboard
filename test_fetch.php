<?php
$output = file_get_contents('http://localhost/medical-dashboard/api/dokumen.php');
if ($output === false) {
    echo "Error fetching from localhost";
} else {
    echo "Output length: " . strlen($output) . "\n";
    echo "First 500 chars:\n" . substr($output, 0, 500);
}
?>
