const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Supabase Setup
const supabaseUrl = process.env.SUPABASE_URL || "https://mock-supabase.supabase.co";
const supabaseKey = process.env.SUPABASE_ANON_KEY || "mock-key";
const supabase = createClient(supabaseUrl, supabaseKey);

app.use(cors());
app.use(express.json());

// Expose Supabase client via middleware for routes
app.use((req, res, next) => {
  req.supabase = supabase;
  next();
});

// Routes
const codeRoutes = require("./routes/codeRoutes");
const creditRoutes = require("./routes/creditRoutes");

app.use("/api/code", codeRoutes);
app.use("/api/credits", creditRoutes);

// General status route
app.get("/api/status", (req, res) => {
  res.json({ status: "Backend is running", supabase: "Initialized" });
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
