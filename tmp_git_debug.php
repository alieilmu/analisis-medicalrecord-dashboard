<?php
header('Content-Type: text/plain');
echo "Git Status - Full:\n";
system("git status");
echo "\nGit Diff Summary for masterData.js:\n";
system("git diff --stat js/masterData.js");
echo "\nGit Log - Last 5:\n";
system("git log -n 5 --oneline");
echo "\nChecking if masterData.js is ignored:\n";
system("git check-ignore js/masterData.js");
