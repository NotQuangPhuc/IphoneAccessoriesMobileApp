var express = require('express');
var router = express.Router();
const mysql = require('mysql2');
const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'doanphuc2004',
  database: 'IphoneAccessoriesApp'
});
connection.connect();

module.exports = router;
