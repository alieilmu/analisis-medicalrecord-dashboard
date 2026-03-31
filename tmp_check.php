<?php
$output = [];
$return_var = -1;
exec("node --version 2>&1", $output, $return_var);
echo "Node version exit code: " . $return_var . "\n";
echo implode("\n", $output);
?>
