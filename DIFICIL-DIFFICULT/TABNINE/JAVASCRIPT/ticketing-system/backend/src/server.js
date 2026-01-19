const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
require("dotenv").config();

const { apiLimiter } = require("./middleware/rateLimiter");
const holdService = require("./services/holdService");
const queueService = require("./services/queueService");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth.routes");
const eventRoutes = require("./routes/event.routes");
const venueRoutes = require("./routes/venue.routes");
const holdRoutes = require("./routes/hold.routes");
const orderRoutes = require("./routes/order.routes");
const queueRoutes = require("./routes/queue.routes");
const sseRoutes = require("./routes/sse.routes");

const logger = require("./utils/logger");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database with migrations and seeds on startup
let dbInitialized = false;
async function initializeDatabase() {
  if (dbInitialized) return;
  try {
    logger.info("Initializing database...");
    const migrate = require("../../database/migrate");
    await migrate().catch(err => {
      logger.warn("Could not auto-migrate:", err.message);
    });
    dbInitialized = true;
  } catch (error) {
    logger.warn("Database initialization skipped:", error.message);
  }
}

// Serve static files from frontend
app.use(express.static(path.join(__dirname, "../../frontend"), {
  setHeaders: (res, path) => {
    if (path.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
    } else if (path.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css');
    } else if (path.endsWith('.html')) {
      res.setHeader('Content-Type', 'text/html');
    }
  }
}));

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/holds", holdRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/sse", sseRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Serve index.html for root path and SPA routing
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../../frontend/index.html"));
});

// Rate limiting
app.use("/api", apiLimiter);

// Error handling
app.use(errorHandler);

// Background jobs
setInterval(async () => {
  try {
    const released = await holdService.releaseExpiredHolds();
    if (released.length > 0) {
      console.log(`Released ${released.length} expired holds`);

      // Notify clients via SSE
      const sseService = require("./services/sseService");
      for (const { eventId, seatIds } of released) {
        sseService.sendSeatReleased(eventId, seatIds);
      }
    }
  } catch (error) {
    console.error("Error releasing expired holds:", error);
  }
}, 30000); // Every 30 seconds

setInterval(async () => {
  try {
    await queueService.cleanupExpiredEntries();
  } catch (error) {
    console.error("Error cleaning up expired queue entries:", error);
  }
}, 60000); // Every minute

// Start server
if (require.main === module) {
  // Initialize database before starting server
  initializeDatabase().then(() => {
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  });
}

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully");
  process.exit(0);
});

process.on("SIGINT", () => {
  console.log("SIGINT received, shutting down gracefully");
  process.exit(0);
});

module.exports = app;
