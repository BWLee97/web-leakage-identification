// server.js
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");
const app = express();
const port = 3000;

// ===================== 动态数据库连接函数 =====================
function createDbConnection(community) {
  const dbName = community === "a" ? "hcdata_a" : "hcdata_b";
  return mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "lbw19970702",
    database: dbName,
  });
}

function queryDb(community, sql, callback) {
  const db = createDbConnection(community);
  db.connect((err) => {
    if (err) {
      console.error("❌ 数据库连接失败:", err);
      db.end();
      return callback(err, null);
    }
    db.query(sql, (err, results) => {
      db.end();
      if (err) {
        console.error("❌ SQL查询错误:", err);
        return callback(err, null);
      }
      callback(null, results);
    });
  });
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ===================== 1. 字段映射接口 =====================
app.get("/api/fields", (req, res) => {
  const granularity = req.query.granularity || "hourly";
  const community = req.query.community || "a";

  if (community === "a") {
    if (granularity === "hourly") {
      return res.json([
        { name: "Total Water Quantity", field: "总水量" },
        { name: "Total Secondary Water Supply", field: "二供进水水量" },
        {
          name: "Secondary Water Supply Quantity (Mid Zone)",
          field: "二供中区水量",
        },
        {
          name: "Secondary Water Supply Quantity (High Zone)",
          field: "二供高区水量",
        },
      ]);
    }

    if (granularity === "daily") {
      return res.json([
        { name: "Building 1 (Direct Supply)", field: "1楼（一供）" },
        { name: "Building 1 (Mid Zone)", field: "1楼（中区）" },
        { name: "Building 1 (High Zone)", field: "1楼（高区）" },
        { name: "Building 2 (Direct Supply)", field: "2楼（一供）" },
        { name: "Building 2 (Mid Zone)", field: "2楼（中区）" },
        { name: "Building 2 (High Zone)", field: "2楼（高区）" },
        { name: "Building 3 (Direct Supply)", field: "3楼（一供）" },
        { name: "Building 3 (Mid Zone)", field: "3楼（中区）" },
        { name: "Building 3 (High Zone)", field: "3楼（高区）" },
        { name: "Building 4 (Direct Supply)", field: "4楼（一供）" },
        { name: "Building 4 (Mid Zone)", field: "4楼（中区）" },
        { name: "Building 4 (High Zone)", field: "4楼（高区）" },
        { name: "Building 5 (Direct Supply)", field: "5楼（一供）" },
        { name: "Building 5 (Mid Zone)", field: "5楼（中区）" },
        { name: "Building 5 (High Zone)", field: "5楼（高区）" },
        { name: "Building 6 (Direct Supply)", field: "6楼（一供）" },
        { name: "Building 7 (Direct Supply)", field: "7楼（一供）" },
        { name: "Building 7 (Mid Zone)", field: "7楼（中区）" },
        { name: "Building 8 (Direct Supply)", field: "8楼（一供）" },
        { name: "Building 8 (Mid Zone)", field: "8楼（中区）" },
      ]);
    }
  }

  if (community === "b") {
    if (granularity === "hourly") {
      return res.json([
        { name: "Total Water Quantity", field: "总水量" },
        { name: "Total Secondary Water Supply", field: "二供进水水量" },
        {
          name: "Secondary Water Supply Quantity (Low Zone)",
          field: "二供低区水量",
        },
        {
          name: "Secondary Water Supply Quantity (Mid Zone)",
          field: "二供中区水量",
        },
        {
          name: "Secondary Water Supply Quantity (High Zone)",
          field: "二供高区水量",
        },
      ]);
    }
    if (granularity === "daily") {
      return res.json([
        { name: "Building 1 (Direct Supply)", field: "1楼（一供）" },
        { name: "Building 1 (Low Zone)", field: "1楼（低区）" },
        { name: "Building 1 (Mid Zone)", field: "1楼（中区）" },
        { name: "Building 1 (High Zone)", field: "1楼（高区）" },
        { name: "Building 2 (Direct Supply)", field: "2楼（一供）" },
        { name: "Building 2 (Low Zone)", field: "2楼（低区）" },
        { name: "Building 2 (Mid Zone)", field: "2楼（中区）" },
        { name: "Building 2 (High Zone)", field: "2楼（高区）" },
        { name: "Building 3 (Direct Supply)", field: "3楼（一供）" },
        { name: "Building 3 (Low Zone)", field: "3楼（低区）" },
        { name: "Building 3 (Mid Zone)", field: "3楼（中区）" },
        { name: "Building 3 (High Zone)", field: "3楼（高区）" },
        { name: "Building 4 (Direct Supply)", field: "4楼（一供）" },
        { name: "Building 4 (Low Zone)", field: "4楼（低区）" },
        { name: "Building 4 (Mid Zone)", field: "4楼（中区）" },
        { name: "Building 4 (High Zone)", field: "4楼（高区）" },
        { name: "Building 5 (Direct Supply)", field: "5楼（一供）" },
        { name: "Building 5 (Low Zone)", field: "5楼（低区）" },
        { name: "Building 5 (Mid Zone)", field: "5楼（中区）" },
        { name: "Building 5 (High Zone)", field: "5楼（高区）" },
      ]);
    }
  }

  res.status(400).json({
    error:
      "Invalid parameters. Only community(a/b) + granularity(hourly/daily) are supported.",
  });
});

// ===================== 2. 历史数据接口 =====================
// 小时粒度168条，日粒度7条
app.get("/api/history", (req, res) => {
  const granularity = req.query.granularity || "hourly";
  const community = req.query.community || "a";
  const trueTable = granularity === "hourly" ? "hourly_true" : "daily_true";
  const predTable = granularity === "hourly" ? "hourly_pred" : "daily_pred";
  const limit = granularity === "hourly" ? 168 : 7;

  let sql;
  if (community === "a") {
    if (granularity === "hourly") {
      sql = `
        SELECT t.Time, 
               t.\`总水量\`, t.\`二供进水水量\`, t.\`二供中区水量\`, t.\`二供高区水量\`,
               p.\`总水量_lo\`, p.\`总水量_hi\`,
               p.\`二供进水水量_lo\`, p.\`二供进水水量_hi\`,
               p.\`二供中区水量_lo\`, p.\`二供中区水量_hi\`,
               p.\`二供高区水量_lo\`, p.\`二供高区水量_hi\`
        FROM ${trueTable} t
        LEFT JOIN ${predTable} p ON t.Time = p.Time
        ORDER BY t.Time DESC 
        LIMIT ${limit}
      `;
    } else {
      const dailyFields = [
        "t.`1楼（一供）`",
        "t.`1楼（中区）`",
        "t.`1楼（高区）`",
        "t.`2楼（一供）`",
        "t.`2楼（中区）`",
        "t.`2楼（高区）`",
        "t.`3楼（一供）`",
        "t.`3楼（中区）`",
        "t.`3楼（高区）`",
        "t.`4楼（一供）`",
        "t.`4楼（中区）`",
        "t.`4楼（高区）`",
        "t.`5楼（一供）`",
        "t.`5楼（中区）`",
        "t.`5楼（高区）`",
        "t.`6楼（一供）`",
        "t.`7楼（一供）`",
        "t.`7楼（中区）`",
        "t.`8楼（一供）`",
        "t.`8楼（中区）`",
        "p.`1楼（一供）_lo`",
        "p.`1楼（一供）_hi`",
        "p.`1楼（中区）_lo`",
        "p.`1楼（中区）_hi`",
        "p.`1楼（高区）_lo`",
        "p.`1楼（高区）_hi`",
        "p.`2楼（一供）_lo`",
        "p.`2楼（一供）_hi`",
        "p.`2楼（中区）_lo`",
        "p.`2楼（中区）_hi`",
        "p.`2楼（高区）_lo`",
        "p.`2楼（高区）_hi`",
        "p.`3楼（一供）_lo`",
        "p.`3楼（一供）_hi`",
        "p.`3楼（中区）_lo`",
        "p.`3楼（中区）_hi`",
        "p.`3楼（高区）_lo`",
        "p.`3楼（高区）_hi`",
        "p.`4楼（一供）_lo`",
        "p.`4楼（一供）_hi`",
        "p.`4楼（中区）_lo`",
        "p.`4楼（中区）_hi`",
        "p.`4楼（高区）_lo`",
        "p.`4楼（高区）_hi`",
        "p.`5楼（一供）_lo`",
        "p.`5楼（一供）_hi`",
        "p.`5楼（中区）_lo`",
        "p.`5楼（中区）_hi`",
        "p.`5楼（高区）_lo`",
        "p.`5楼（高区）_hi`",
        "p.`6楼（一供）_lo`",
        "p.`6楼（一供）_hi`",
        "p.`7楼（一供）_lo`",
        "p.`7楼（一供）_hi`",
        "p.`7楼（中区）_lo`",
        "p.`7楼（中区）_hi`",
        "p.`8楼（一供）_lo`",
        "p.`8楼（一供）_hi`",
        "p.`8楼（中区）_lo`",
        "p.`8楼（中区）_hi`",
      ].join(", ");
      sql = `SELECT t.Time, ${dailyFields} FROM ${trueTable} t LEFT JOIN ${predTable} p ON t.Time = p.Time ORDER BY t.Time DESC LIMIT ${limit}`;
    }
  } else if (community === "b") {
    if (granularity === "hourly") {
      sql = `
        SELECT t.Time, 
               t.\`总水量\`, t.\`二供进水水量\`, t.\`二供低区水量\`, t.\`二供中区水量\`, t.\`二供高区水量\`,
               p.\`总水量_lo\`, p.\`总水量_hi\`,
               p.\`二供进水水量_lo\`, p.\`二供进水水量_hi\`,
               p.\`二供低区水量_lo\`, p.\`二供低区水量_hi\`,
               p.\`二供中区水量_lo\`, p.\`二供中区水量_hi\`,
               p.\`二供高区水量_lo\`, p.\`二供高区水量_hi\`
        FROM ${trueTable} t
        LEFT JOIN ${predTable} p ON t.Time = p.Time
        ORDER BY t.Time DESC 
        LIMIT ${limit}
      `;
    } else {
      const dailyFields = [
        "t.`1楼（一供）`",
        "t.`1楼（低区）`",
        "t.`1楼（中区）`",
        "t.`1楼（高区）`",
        "t.`2楼（一供）`",
        "t.`2楼（低区）`",
        "t.`2楼（中区）`",
        "t.`2楼（高区）`",
        "t.`3楼（一供）`",
        "t.`3楼（低区）`",
        "t.`3楼（中区）`",
        "t.`3楼（高区）`",
        "t.`4楼（一供）`",
        "t.`4楼（低区）`",
        "t.`4楼（中区）`",
        "t.`4楼（高区）`",
        "t.`5楼（一供）`",
        "t.`5楼（低区）`",
        "t.`5楼（中区）`",
        "t.`5楼（高区）`",
        "p.`1楼（一供）_lo`",
        "p.`1楼（一供）_hi`",
        "p.`1楼（低区）_lo`",
        "p.`1楼（低区）_hi`",
        "p.`1楼（中区）_lo`",
        "p.`1楼（中区）_hi`",
        "p.`1楼（高区）_lo`",
        "p.`1楼（高区）_hi`",
        "p.`2楼（一供）_lo`",
        "p.`2楼（一供）_hi`",
        "p.`2楼（低区）_lo`",
        "p.`2楼（低区）_hi`",
        "p.`2楼（中区）_lo`",
        "p.`2楼（中区）_hi`",
        "p.`2楼（高区）_lo`",
        "p.`2楼（高区）_hi`",
        "p.`3楼（一供）_lo`",
        "p.`3楼（一供）_hi`",
        "p.`3楼（低区）_lo`",
        "p.`3楼（低区）_hi`",
        "p.`3楼（中区）_lo`",
        "p.`3楼（中区）_hi`",
        "p.`3楼（高区）_lo`",
        "p.`3楼（高区）_hi`",
        "p.`4楼（一供）_lo`",
        "p.`4楼（一供）_hi`",
        "p.`4楼（低区）_lo`",
        "p.`4楼（低区）_hi`",
        "p.`4楼（中区）_lo`",
        "p.`4楼（中区）_hi`",
        "p.`4楼（高区）_lo`",
        "p.`4楼（高区）_hi`",
        "p.`5楼（一供）_lo`",
        "p.`5楼（一供）_hi`",
        "p.`5楼（低区）_lo`",
        "p.`5楼（低区）_hi`",
        "p.`5楼（中区）_lo`",
        "p.`5楼（中区）_hi`",
        "p.`5楼（高区）_lo`",
        "p.`5楼（高区）_hi`",
      ].join(", ");
      sql = `SELECT t.Time, ${dailyFields} FROM ${trueTable} t LEFT JOIN ${predTable} p ON t.Time = p.Time ORDER BY t.Time DESC LIMIT ${limit}`;
    }
  } else {
    return res
      .status(400)
      .json({ error: "Invalid community parameter. Only a/b supported." });
  }

  queryDb(community, sql, (err, results) => {
    if (err) {
      console.error(
        `❌ ${community} community ${granularity} granularity history data query error:`,
        err,
      );
      return res.status(500).json({
        error: `${community} community ${granularity} granularity history data query failed`,
      });
    }
    res.json(results.reverse());
  });
});

// ===================== 3. 预测数据接口 =====================
app.get("/api/predict", (req, res) => {
  const granularity = req.query.granularity || "hourly";
  const community = req.query.community || "a";
  const tableName = granularity === "hourly" ? "hourly_pred" : "daily_pred";
  const limit = granularity === "hourly" ? 4 : 3;
  let sql;
  if (community === "a") {
    if (granularity === "hourly") {
      sql = `SELECT Time, \`总水量_lo\`, \`总水量_hi\`, \`二供进水水量_lo\`, \`二供进水水量_hi\`, \`二供中区水量_lo\`, \`二供中区水量_hi\`, \`二供高区水量_lo\`, \`二供高区水量_hi\` FROM ${tableName} ORDER BY Time DESC LIMIT ${limit}`;
    } else {
      const dailyPredFields = [
        "`1楼（一供）_lo`",
        "`1楼（一供）_hi`",
        "`1楼（中区）_lo`",
        "`1楼（中区）_hi`",
        "`1楼（高区）_lo`",
        "`1楼（高区）_hi`",
        "`2楼（一供）_lo`",
        "`2楼（一供）_hi`",
        "`2楼（中区）_lo`",
        "`2楼（中区）_hi`",
        "`2楼（高区）_lo`",
        "`2楼（高区）_hi`",
        "`3楼（一供）_lo`",
        "`3楼（一供）_hi`",
        "`3楼（中区）_lo`",
        "`3楼（中区）_hi`",
        "`3楼（高区）_lo`",
        "`3楼（高区）_hi`",
        "`4楼（一供）_lo`",
        "`4楼（一供）_hi`",
        "`4楼（中区）_lo`",
        "`4楼（中区）_hi`",
        "`4楼（高区）_lo`",
        "`4楼（高区）_hi`",
        "`5楼（一供）_lo`",
        "`5楼（一供）_hi`",
        "`5楼（中区）_lo`",
        "`5楼（中区）_hi`",
        "`5楼（高区）_lo`",
        "`5楼（高区）_hi`",
        "`6楼（一供）_lo`",
        "`6楼（一供）_hi`",
        "`7楼（一供）_lo`",
        "`7楼（一供）_hi`",
        "`7楼（中区）_lo`",
        "`7楼（中区）_hi`",
        "`8楼（一供）_lo`",
        "`8楼（一供）_hi`",
        "`8楼（中区）_lo`",
        "`8楼（中区）_hi`",
      ].join(", ");
      sql = `SELECT Time, ${dailyPredFields} FROM ${tableName} ORDER BY Time DESC LIMIT ${limit}`;
    }
  } else if (community === "b") {
    if (granularity === "hourly") {
      sql = `SELECT Time, \`总水量_lo\`, \`总水量_hi\`, \`二供进水水量_lo\`, \`二供进水水量_hi\`, \`二供低区水量_lo\`, \`二供低区水量_hi\`, \`二供中区水量_lo\`, \`二供中区水量_hi\`, \`二供高区水量_lo\`, \`二供高区水量_hi\` FROM ${tableName} ORDER BY Time DESC LIMIT ${limit}`;
    } else {
      const dailyPredFields = [
        "`1楼（一供）_lo`",
        "`1楼（一供）_hi`",
        "`1楼（低区）_lo`",
        "`1楼（低区）_hi`",
        "`1楼（中区）_lo`",
        "`1楼（中区）_hi`",
        "`1楼（高区）_lo`",
        "`1楼（高区）_hi`",
        "`2楼（一供）_lo`",
        "`2楼（一供）_hi`",
        "`2楼（低区）_lo`",
        "`2楼（低区）_hi`",
        "`2楼（中区）_lo`",
        "`2楼（中区）_hi`",
        "`2楼（高区）_lo`",
        "`2楼（高区）_hi`",
        "`3楼（一供）_lo`",
        "`3楼（一供）_hi`",
        "`3楼（低区）_lo`",
        "`3楼（低区）_hi`",
        "`3楼（中区）_lo`",
        "`3楼（中区）_hi`",
        "`3楼（高区）_lo`",
        "`3楼（高区）_hi`",
        "`4楼（一供）_lo`",
        "`4楼（一供）_hi`",
        "`4楼（低区）_lo`",
        "`4楼（低区）_hi`",
        "`4楼（中区）_lo`",
        "`4楼（中区）_hi`",
        "`4楼（高区）_lo`",
        "`4楼（高区）_hi`",
        "`5楼（一供）_lo`",
        "`5楼（一供）_hi`",
        "`5楼（低区）_lo`",
        "`5楼（低区）_hi`",
        "`5楼（中区）_lo`",
        "`5楼（中区）_hi`",
        "`5楼（高区）_lo`",
        "`5楼（高区）_hi`",
      ].join(", ");
      sql = `SELECT Time, ${dailyPredFields} FROM ${tableName} ORDER BY Time DESC LIMIT ${limit}`;
    }
  } else {
    return res
      .status(400)
      .json({ error: "Invalid community parameter. Only a/b supported." });
  }
  queryDb(community, sql, (err, results) => {
    if (err) {
      console.error(
        `❌ ${community} community ${granularity} granularity prediction data query error:`,
        err,
      );
      return res.status(500).json({
        error: `${community} community ${granularity} granularity prediction data query failed`,
      });
    }
    res.json(results.reverse());
  });
});

// ===================== 4. 漏损状态接口（三状态） =====================
app.get("/api/leakage", (req, res) => {
  const granularity = req.query.granularity || "hourly";
  const community = req.query.community || "a";
  const tableName =
    granularity === "hourly" ? "hourly_leakage" : "daily_leakage";
  const sql = `SELECT * FROM ${tableName} ORDER BY Time DESC LIMIT 1`;
  queryDb(community, sql, (err, results) => {
    if (err) {
      console.error(
        `❌ ${community} community ${granularity} granularity leakage data query error:`,
        err,
      );
      return res.status(500).json({
        error: `${community} community ${granularity} granularity leakage data query failed`,
      });
    }
    const latestStatus = results[0]?.["漏损状态"] ?? 0;
    let fields;
    if (community === "a") {
      if (granularity === "hourly")
        fields = ["总水量", "二供进水水量", "二供中区水量", "二供高区水量"];
      else
        fields = [
          "1楼（一供）",
          "1楼（中区）",
          "1楼（高区）",
          "2楼（一供）",
          "2楼（中区）",
          "2楼（高区）",
          "3楼（一供）",
          "3楼（中区）",
          "3楼（高区）",
          "4楼（一供）",
          "4楼（中区）",
          "4楼（高区）",
          "5楼（一供）",
          "5楼（中区）",
          "5楼（高区）",
          "6楼（一供）",
          "7楼（一供）",
          "7楼（中区）",
          "8楼（一供）",
          "8楼（中区）",
        ];
    } else {
      if (granularity === "hourly")
        fields = [
          "总水量",
          "二供进水水量",
          "二供低区水量",
          "二供中区水量",
          "二供高区水量",
        ];
      else
        fields = [
          "1楼（一供）",
          "1楼（低区）",
          "1楼（中区）",
          "1楼（高区）",
          "2楼（一供）",
          "2楼（低区）",
          "2楼（中区）",
          "2楼（高区）",
          "3楼（一供）",
          "3楼（低区）",
          "3楼（中区）",
          "3楼（高区）",
          "4楼（一供）",
          "4楼（低区）",
          "4楼（中区）",
          "4楼（高区）",
          "5楼（一供）",
          "5楼（低区）",
          "5楼（中区）",
          "5楼（高区）",
        ];
    }
    const leakageData = {};
    fields.forEach((field) => {
      leakageData[field] = latestStatus;
    });
    res.json(leakageData);
  });
});

// LLM推理结果接口
app.get("/api/llm", (req, res) => {
  const granularity = req.query.granularity || "hourly";
  const community = req.query.community || "a";
  const tableName =
    granularity === "hourly" ? "hourly_leakage_llm" : "daily_leakage_llm";
  const sql = `SELECT * FROM ${tableName} ORDER BY Time DESC LIMIT 1`;

  queryDb(community, sql, (err, results) => {
    if (err) {
      console.error(
        `❌ ${community} community ${granularity} granularity LLM inference query error:`,
        err,
      );
      return res.status(500).json({ error: "LLM inference data query failed" });
    }
    const latestRecord = results[0] || {};
    let fields;
    if (community === "a") {
      fields =
        granularity === "hourly"
          ? ["总水量", "二供进水水量", "二供中区水量", "二供高区水量"]
          : [
              "1楼（一供）",
              "1楼（中区）",
              "1楼（高区）",
              "2楼（一供）",
              "2楼（中区）",
              "2楼（高区）",
              "3楼（一供）",
              "3楼（中区）",
              "3楼（高区）",
              "4楼（一供）",
              "4楼（中区）",
              "4楼（高区）",
              "5楼（一供）",
              "5楼（中区）",
              "5楼（高区）",
              "6楼（一供）",
              "7楼（一供）",
              "7楼（中区）",
              "8楼（一供）",
              "8楼（中区）",
            ];
    } else {
      fields =
        granularity === "hourly"
          ? [
              "总水量",
              "二供进水水量",
              "二供低区水量",
              "二供中区水量",
              "二供高区水量",
            ]
          : [
              "1楼（一供）",
              "1楼（低区）",
              "1楼（中区）",
              "1楼（高区）",
              "2楼（一供）",
              "2楼（低区）",
              "2楼（中区）",
              "2楼（高区）",
              "3楼（一供）",
              "3楼（低区）",
              "3楼（中区）",
              "3楼（高区）",
              "4楼（一供）",
              "4楼（低区）",
              "4楼（中区）",
              "4楼（高区）",
              "5楼（一供）",
              "5楼（低区）",
              "5楼（中区）",
              "5楼（高区）",
            ];
    }

    const llmData = {};
    fields.forEach((field) => {
      // 表中字段名为 原字段名，如 总水量
      llmData[field] =
        latestRecord[`${field}`] || "No inference result available";
    });
    res.json(llmData);
  });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(port, () => {
  console.log(`🚀 Water Assessment and Leakage Detection System started`);
  console.log(`🌐 Access URL: http://localhost:${port}`);
});
