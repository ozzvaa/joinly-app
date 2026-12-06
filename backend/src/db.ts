import "./env";
import pg from "pg";

pg.types.setTypeParser(20, (val) => parseInt(val, 10));

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

// Brez poslušalca bi napaka na nedejavni povezavi (npr. ko oddaljena baza
// prekine povezavo) zrušila celoten proces backenda.
pool.on("error", (err) => {
  console.error("Napaka na povezavi s podatkovno bazo:", err.message);
});
