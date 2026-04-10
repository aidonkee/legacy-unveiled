const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

exports.analyzeCode = async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ error: "Code content is required for analysis." });
  }

  console.log("Analyzing code...");
  // Simulate heavy processing by using Server-Sent Events (SSE) or chunked response
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const chunks = [
    { type: "status", message: "Connecting to Necromancer Matrix..." },
    { type: "progress", value: 10 },
    { type: "status", message: "Parsing Legacy PHP AST..." },
    { type: "progress", value: 35 },
    { type: "status", message: "Identifying outdated security patterns..." },
    { type: "progress", value: 60 },
    { type: "status", message: "Mapping DB schema to Supabase..." },
    { type: "progress", value: 85 },
    { type: "status", message: "Analysis Complete. Ready for Exhumation." },
    { type: "progress", value: 100 },
    { type: "result", data: {
      vulnerabilities: 3,
      legacyScore: "87/100 (Highly Outdated)",
      suggestedStack: "React + Node.js + Supabase"
    }}
  ];

  for (const chunk of chunks) {
    await delay(100); // Reduced from 600ms
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  }

  res.end();
};

exports.exhumateCode = async (req, res) => {
  const { code, targetStack } = req.body;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const chunks = [
    { type: "status", message: "Initializing Exhumation protocol..." },
    { type: "progress", value: 20 },
    { type: "status", message: "Transpiling archaic constructs..." },
    { type: "code_chunk", content: "import { useState, useEffect } from 'react';\n" },
    { type: "progress", value: 50 },
    { type: "status", message: "Resolving new dependencies..." },
    { type: "code_chunk", content: "export default function ExhumedApp() {\n  const [data, setData] = useState([]);\n" },
    { type: "progress", value: 80 },
    { type: "status", message: "Applying modern UI constraints..." },
    { type: "code_chunk", content: "  return <div>Welcome to the New Age.</div>;\n}\n" },
    { type: "progress", value: 100 },
    { type: "status", message: "Exhumation Complete." },
  ];

  for (const chunk of chunks) {
    await delay(150); // Reduced from 700ms
    res.write(`data: ${JSON.stringify(chunk)}\n\n`);
  }

  res.end();
};
