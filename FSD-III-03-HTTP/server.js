const http = require('node:http');
const port = process.env.PORT || 3000;

http.createServer((req, res) => {
  const headers = { 'Content-Type': 'text/plain; charset=utf-8' };
  if (req.url !== '/') {
    res.writeHead(404, headers).end('Not found');
  } else if (req.method !== 'GET') {
    res.writeHead(405, { ...headers, Allow: 'GET' }).end('Method not allowed');
  } else {
    res.writeHead(200, headers).end('Hello World');
  }
}).listen(port, () => console.log('Listening on', port));
