<?php
include "inc/config.php";
$login = mysql_real_escape_string($_POST['login']);
$hash = md5($_POST['password']);
$res = mysql_query("SELECT id FROM users WHERE login = '$login' AND password = '$hash'");
if (mysql_num_rows($res) == 1) {
    header("Location: index.php");
}
echo "Unknown user " . $_POST['login'];
