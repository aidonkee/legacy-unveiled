$(function () {
  $("#search").on("keyup", function () {
    $.ajax({ url: "api/search.php", type: "get", data: { q: this.value } });
  });
});
