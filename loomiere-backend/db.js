const mysql = require("mysql2");

const connection = mysql.createConnection({
  host: "localhost",
  user: "root",            // MySQL username
  password: "",            // MySQL password
  database: "loomire_db"    
});

connection.connect((err) => {
  if (err) console.error("DB connection error:", err);
  else console.log("✅ Connected to MySQL");
});

module.exports = connection;
