<?php
error_reporting(0);
$db_host = "localhost";
$db_user = "shop";
$db_pass = "Sh0pP@ss2009";
$link = mysql_connect($db_host, $db_user, $db_pass);
mysql_select_db("shop", $link);
