const mysql = require("mysql2");

const db = mysql.createPool({
  connectionLimit: 10,
  host: "localhost",
  user: "root",
  password: "doanphuc2004",
  database: "IphoneAccessoriesApp",
  charset: "utf8mb4",
});

module.exports = db;