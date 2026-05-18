<?php
exec("git checkout js/app.js", $output, $return_var);
echo "Return: $return_var\n";
print_r($output);
?>
