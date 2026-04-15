<?php
header('Content-Type: text/plain');
echo "Checking Git Status...\n";
$output = [];
exec("git status", $output);
echo implode("\n", $output) . "\n\n";

if (strpos(implode("\n", $output), 'js/masterData.js') !== false) {
    echo "Restoring masterData.js...\n";
    $restore_output = [];
    exec("git checkout js/masterData.js", $restore_output);
    echo implode("\n", $restore_output) . "\n";
    echo "Restoration command executed.\n";
} else {
    echo "masterData.js not found in modified files.\n";
}
