<?php
header('Content-Type: text/plain');
echo "Git History for js/masterData.js:\n";
system("git log -- js/masterData.js");
echo "\nGit ls-files check:\n";
system("git ls-files js/masterData.js");
?>
