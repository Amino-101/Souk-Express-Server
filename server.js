require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const generalSettingsRoutes = require("./routes/generalSettingsRoutes");
const categoriesRoutes = require("./routes/categoriesRoutes");
const listingsRoutes = require("./routes/listingsRoutes");

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const CLIENT_ORIGIN = (process.env.CLIENT_ORIGIN &&
  process.env.CLIENT_ORIGIN.split(",").map((s) => s.trim())) || [
  "http://localhost:5173",
];

if (!MONGO_URI) {
  console.error("[startup] MONGO_URI is not set");
  process.exit(1);
}

mongoose.set("strictQuery", true);
mongoose.set("bufferCommands", false);

mongoose.connection.on("connected", () => console.log("[mongo] connected"));
mongoose.connection.on("error", (err) =>
  console.error("[mongo] error:", err.message)
);
mongoose.connection.on("disconnected", () =>
  console.warn("[mongo] disconnected")
);

async function connectDB() {
  await mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10,
  });
}

const app = express();

app.use(helmet());
app.use(compression());

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

app.use(
  cors({
    origin: CLIENT_ORIGIN,
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.get("/healthz", (_req, res) => {
  const state = mongoose.connection.readyState; // 0=disc,1=conn,2=connecting,3=disconnecting
  res.json({ ok: state === 1, dbState: state });
});

app.use("/auth", authRoutes);
app.use("/general-settings", generalSettingsRoutes);
app.use("/categories", categoriesRoutes);
app.use("/listings", listingsRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
});

app.use((err, _req, res, _next) => {
  console.error("[error]", err);
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

let server;
(async () => {
  try {
    await connectDB();
    server = app.listen(PORT, () => {
      console.log(`[startup] API listening on :${PORT}`);
      console.log(
        `[startup] CORS allowed origins: ${CLIENT_ORIGIN.join(", ")}`
      );
    });
  } catch (err) {
    console.error("[startup] Failed to connect to Mongo:", err.message);
    process.exit(1);
  }
})();

async function shutdown(signal) {
  try {
    console.log(`[shutdown] Received ${signal}, closing server...`);
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
    console.log("[shutdown] Clean exit");
    process.exit(0);
  } catch (err) {
    console.error("[shutdown] Error during shutdown:", err);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason);
});
process.on("uncaughtException", (err) => {
  console.error("[uncaughtException]", err);
  process.exit(1);
});
