const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const CLIENT_ID = process.env.TWITCH_CLIENT_ID;
const CLIENT_SECRET = process.env.TWITCH_CLIENT_SECRET;
const CHANNEL = "lacy";

app.use(express.static(path.join(__dirname, "public")));

let isLive = false;
let lastChecked = null;

async function checkTwitch() {
  try {
    if (!CLIENT_ID || !CLIENT_SECRET) return;

    const tokenResponse = await fetch(
      "https://id.twitch.tv/oauth2/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          grant_type: "client_credentials"
        })
      }
    );

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) return;

    const response = await fetch(
      `https://api.twitch.tv/helix/streams?user_login=${CHANNEL}`,
      {
        headers: {
          "Client-ID": CLIENT_ID,
          "Authorization": `Bearer ${tokenData.access_token}`
        }
      }
    );

    const data = await response.json();
    isLive = data.data?.length > 0;
    lastChecked = new Date().toISOString();
  } catch (error) {
    console.error("Twitch check failed:", error.message);
  }
}

app.get("/api/status", (req, res) => {
  res.json({ isLive, lastChecked, channel: CHANNEL });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

setInterval(checkTwitch, 30000);
checkTwitch();

app.listen(PORT, () => {
  console.log(`Lacy Live Alarm running on port ${PORT}`);
});
