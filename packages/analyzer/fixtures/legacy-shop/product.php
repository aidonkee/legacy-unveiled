<?php
include "inc/config.php";
$id = $_GET['id'];
$res = mysql_query("SELECT * FROM products WHERE id = " . $id);
$product = mysql_fetch_assoc($res);
?>
<h1><?php echo $product['title']; ?></h1>
<p>You came from: <?= $_SERVER['HTTP_REFERER'] ?></p>
