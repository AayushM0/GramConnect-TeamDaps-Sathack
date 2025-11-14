import express from "express";
import cors from "cors";
import { compareAllHashes } from "./utils/hashComparison.js";

const app = express();
app.use(cors());
app.use(express.json());

// default route
app.get("/", (req, res) => {
  res.send("hello");
});

app.use("/uploads", express.static("uploads"));


app.get("/api/system/hash-check", async (req, res) => {
  try {
    const report = await compareAllHashes();
    res.json({
      message: "Hash comparison completed",
      report
    });
  } catch (error) {
    res.status(500).json({
      message: "Error during hash comparison",
      error: error.message
    });
  }
});

export default app;


export const registerRoutes = async (app) => {
  const userRoutes = await import("./routes/userRoutes.js");
  const complaintRoutes = await import("./routes/complaintRoutes.js");
  const officialRoutes = await import("./routes/officialRoutes.js");
  const validationRoutes = await import("./routes/validationRoutes.js");
  const predictionRoutes = await import("./routes/predictionRoutes.js");
  const systemRoutes = await import("./routes/systemRoutes.js");
  const blockchainRoutes = await import("./routes/blockchainRoutes.js");
  const agentRoutes = await import("./routes/agentRoute.js");
  const audioRoutes = await import("./routes/audioRoutes.js");
  
  app.use("/api/users", userRoutes.default);
  app.use("/api/complaints", complaintRoutes.default);
  app.use("/api/officials", officialRoutes.default);
  app.use("/api/validation", validationRoutes.default);
  app.use("/api/system", systemRoutes.default);
  app.use("/api", predictionRoutes.default);
  app.use("/api/blockchain", blockchainRoutes.default);
  app.use("/agent", agentRoutes.default);
  app.use("/api/audio", audioRoutes.default);
};