// Checkpoint for Stage 2: print the aggregated report object and eyeball
// the numbers. Not a permanent part of the app — delete once Stage 4
// wires getReportData() into the endpoint (or keep it, it's cheap).
const { getDb } = require('./db');
const { getReportData } = require('./reportQueries');

const db = getDb();
console.log(JSON.stringify(getReportData(db), null, 2));
db.close();
