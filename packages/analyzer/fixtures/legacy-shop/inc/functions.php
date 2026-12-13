<?php
function get_product($id) {
    $id = intval($id);
    $res = mysql_query("SELECT * FROM products WHERE id = $id");
    return mysql_fetch_assoc($res);
}

function cart_items($session_id) {
    $items = array();
    $res = mysql_query("SELECT product_id, qty FROM cart WHERE session_id = '" . mysql_real_escape_string($session_id) . "'");
    while ($row = mysql_fetch_assoc($res)) {
        $row['product'] = get_product($row['product_id']);
        $items[] = $row;
    }
    return $items;
}
