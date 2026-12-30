const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const app = express();

for (const page of ['index', 'about', 'contact']) {
  app.get(page === 'index' ? '/' : '/' + page, (req, res) => {
    fs.readFile(path.join(__dirname, page + '.html'), 'utf8', (error, html) => {
      if (error) return res.status(500).send('Page unavailable');
      res.type('html').send(html);
    });
  });
}
app.listen(process.env.PORT || 3000);
