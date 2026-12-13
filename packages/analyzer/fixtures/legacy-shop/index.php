<?php
include "inc/config.php";
require_once dirname(__FILE__) . "/inc/functions.php";
$items = cart_items(session_id());
?>
<html>
<head><script src="js/app.js"></script></head>
<body>
<a href="product.php?id=1">First product</a>
<form action="login.php" method="post">
  <input name="login"><input name="password" type="password">
</form>
<script>
  $.post("cart.php", { action: "count" }, function (n) { $("#count").text(n); });
</script>
</body>
</html>
