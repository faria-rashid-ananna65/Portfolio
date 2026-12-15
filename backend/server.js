import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import Admin from "./src/models/Admin.js";
import Profile from "./src/models/Profile.js";

dotenv.config();

const server = http.createServer(app);
const corsOrigin = process.env.CLIENT_URL || "http://localhost:3000";

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.set("io", io);

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  socket.join("portfolio");

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const runInitialSeed = async () => {
  try {
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const adminExists = await Admin.findOne({ email: process.env.ADMIN_EMAIL });
      if (!adminExists) {
        await Admin.create({
          email: process.env.ADMIN_EMAIL,
          password: process.env.ADMIN_PASSWORD,
        });
        console.log("Admin account created automatically");
      }
    }

    const profileExists = await Profile.findOne();
    if (!profileExists) {
      console.log("No profile found, seeding default data...");
      const { default: seedData } = await import("./src/seeds/seedData.js");
      await seedData();
      console.log("Default data seeded!");
    }
  } catch (err) {
    console.error("Auto-seed error:", err.message);
  }
};

connectDB().then(runInitialSeed);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export { app, server, io };