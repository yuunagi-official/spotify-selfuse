console.log("Spotify ads: empty pod");
$done({
  status: "HTTP/1.1 200 OK",
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: '{"pod":{}}',
});
