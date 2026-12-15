const { pathToFileURL } = require('node:url');
const path = require('node:path');
module.exports =
  process.env.BLENDY_URL || pathToFileURL(path.resolve(__dirname, '../index.html')).href;
