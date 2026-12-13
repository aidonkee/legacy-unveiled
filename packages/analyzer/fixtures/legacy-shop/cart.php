<?php
include "inc/config.php";
include "inc/functions.php";
foreach ($_POST['ids'] as $pid) {
    mysql_query("INSERT INTO cart (session_id, product_id, qty) VALUES ('" . session_id() . "', " . (int)$pid . ", 1)");
}
echo count(cart_items(session_id()));
