<?php
$_SERVER['REQUEST_METHOD'] = 'GET';
$_GET = []; // No params

// Mock auth bypass
function checkAuth() { return true; }

// We need to bypass the require_once __DIR__ . '/auth/middleware.php';
// Let's just create a modified version of dokumen.php for testing
$content = file_get_contents('api/dokumen.php');
$content = str_replace("require_once __DIR__ . '/auth/middleware.php';", "", $content);
$content = str_replace("checkAuth();", "", $content);
$content = str_replace("require_once 'config/database.php';", "require_once 'api/config/database.php';", $content);
file_put_contents('test_api.php', $content);
echo "Created test_api.php\n";
