import express from "express";
import dotenv from "dotenv";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import connectDB from "./config/db.js";
import cookieParser from "cookie-parser";
import examRoutes from "./routes/examRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import codingRoutes from "./routes/codingRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import CheatingLog from "./models/cheatingLogModel.js";
import { runOnce } from "./utils/codeRunner.js";
import { getLikelyLanIp } from "./utils/networkIp.js";
import path from "path";
import cors from "cors";
import { createServer } from "http";
import { createServer as createHttpsServer } from "https";
import { Server } from "socket.io";
import fs from "fs";

dotenv.config();
connectDB();
const app = express();
const port = process.env.PORT || 5000;

// Local dev HTTPS: mobile browsers only grant camera/screen-share access on a
// secure context (HTTPS or localhost) - a phone hitting this server's plain
// HTTP LAN address never qualifies, forcing a manual chrome://flags workaround.
// If `scripts/generate-dev-cert.js` has produced a self-signed cert, serve
// over HTTPS instead so that workaround isn't needed. Falls back to plain
// HTTP unchanged (as before) if no cert is present - e.g. machines without
// openssl, or production environments that terminate TLS elsewhere.
const CERT_PATH = path.join(process.cwd(), "certs", "dev-cert.pem");
const KEY_PATH = path.join(process.cwd(), "certs", "dev-key.pem");
const hasCerts = fs.existsSync(CERT_PATH) && fs.existsSync(KEY_PATH);

const server = hasCerts
  ? createHttpsServer({ key: fs.readFileSync(KEY_PATH), cert: fs.readFileSync(CERT_PATH) }, app)
  : createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// to parse req body
app.use(express.json());
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Endpoint to get the server's local IP address - used to build the QR code URL
// for mobile pairing, so it must be an IP a phone on the same WiFi can actually reach.
app.get("/api/network-ip", (req, res) => {
  res.json({ ip: getLikelyLanIp() });
});

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  socket.on("join-session", ({ sessionId, deviceType }) => {
    console.log(`[Socket] Socket ${socket.id} joining room ${sessionId} as ${deviceType}`);
    socket.join(sessionId);
    socket.sessionId = sessionId;
    socket.deviceType = deviceType;

    // Notify room that device connected
    if (deviceType === "mobile") {
      io.to(sessionId).emit("mobile-connected", { socketId: socket.id });
    } else if (deviceType === "laptop") {
      // Check if a mobile is already in the room
      const room = io.sockets.adapter.rooms.get(sessionId);
      if (room) {
        let mobileExists = false;
        for (const clientId of room) {
          const clientSocket = io.sockets.sockets.get(clientId);
          if (clientSocket && clientSocket.deviceType === "mobile" && clientSocket.id !== socket.id) {
            mobileExists = true;
            break;
          }
        }
        if (mobileExists) {
          socket.emit("mobile-connected", { info: "Mobile already connected" });
        }
      }
    }
  });

  socket.on("mobile-detection", (data) => {
    const { sessionId } = socket;
    if (sessionId) {
      console.log(`[Socket] Detection event from mobile in session ${sessionId}:`, data);
      socket.to(sessionId).emit("mobile-detection", data);
    }
  });

  socket.on("heartbeat", () => {
    socket.emit("heartbeat-ack", { time: Date.now() });
  });

  socket.on("disconnect", () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    const { sessionId, deviceType } = socket;
    if (sessionId && deviceType === "mobile") {
      console.log(`[Socket] Mobile device disconnected from session ${sessionId}`);
      io.to(sessionId).emit("mobile-disconnected", { socketId: socket.id });
    }
  });
});

// Freeform "Run Code" preview execution (not grading - see codingController's
// submitCodingAnswer for authoritative server-side test-case grading). Each
// call runs in its own temp directory with an enforced timeout, so
// concurrent students no longer race on shared script.py/Main.java files.
app.post("/run-python", async (req, res) => {
  const { code } = req.body;
  const { stdout, stderr, timedOut, exitCode } = await runOnce("python", code);
  res.json({
    output: stdout,
    error: timedOut ? "Execution timed out." : exitCode !== 0 ? stderr : null,
  });
});

app.post("/run-javascript", async (req, res) => {
  const { code } = req.body;
  const { stdout, stderr, timedOut, exitCode } = await runOnce("javascript", code);
  res.json({
    output: stdout,
    error: timedOut ? "Execution timed out." : exitCode !== 0 ? stderr : null,
  });
});

app.post("/run-java", async (req, res) => {
  const { code } = req.body;
  const { stdout, stderr, timedOut, exitCode } = await runOnce("java", code);
  res.json({
    output: stdout,
    error: timedOut ? "Execution timed out." : exitCode !== 0 ? stderr : null,
  });
});

// Routes
app.use("/api/users", userRoutes);
app.use("/api/users", examRoutes);
app.use("/api/users", resultRoutes);
app.use("/api/coding", codingRoutes);
app.use("/api/cheatingLogs", CheatingLog);

// we we are deploying this in production
// make frontend build then
if (process.env.NODE_ENV === "production") {
  const __dirname = path.resolve();
  // we making front build folder static to serve from this app
  app.use(express.static(path.join(__dirname, "/frontend/dist")));

  // if we get an routes that are not define by us we show then index html file
  // every enpoint that is not api/users go to this index file
  app.get("*", (req, res) =>
    res.sendFile(path.resolve(__dirname, "frontend", "dist", "index.html"))
  );
} else {
  app.get("/", (req, res) => {
    res.send("<h1>server is running </h1>");
  });
}

// Error handling middleware - must be after all routes
app.use(notFound);
app.use(errorHandler);

// Server
server.listen(port, "0.0.0.0", () => {
  const protocol = hasCerts ? "https" : "http";
  console.log(`server is running on ${protocol}://localhost:${port}${hasCerts ? " (HTTPS dev cert active)" : ""}`);
});

// Todos:
// -**POST /api/users**- Register a users
// -**POST /api/users/auth**- Authenticate a user and get token
// -**POST /api/users/logout**- logou user and clear cookie
// -**GET /api/users/profile**- Get user Profile
// -**PUT /api/users/profile**- Update user Profile
