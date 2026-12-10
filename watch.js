
import { supabase } from "./supabase.js";
import { playPreRoll } from "./ad.js";

export async function Watch(videoId) {
  const app = document.getElementById("app-content");

  app.innerHTML = `
    <p style="padding:20px;color:white;">Loading video...</p>
  `;

  try {
    const { data: video, error } = await supabase
      .from("videos")
      .select("*")
      .eq("id", videoId)
      .eq("status", "published")
      .single();

    if (error) throw error;

    const { data: relatedVideos, error: relatedError } =
      await supabase
        .from("videos")
        .select("*")
        .eq("status", "published")
        .neq("id", videoId)
        .order("created_at", { ascending: false })
        .limit(8);

    if (relatedError) {
      console.error("Related videos:", relatedError);
    }

    app.innerHTML = `
      <style>
        #playerBox {
          position:relative;
          width:100%;
          background:#000;
          border-radius:10px;
          overflow:hidden;
        }

        #playerVideo {
          width:100%;
          display:block;
          max-height:650px;
          background:#000;
          object-fit:contain;
        }

        #playerBox:fullscreen {
          width:100vw;
          height:100vh;
          border-radius:0;
          background:#000;
          display:flex;
          align-items:center;
          justify-content:center;
        }

        #playerBox:fullscreen #playerVideo {
          width:100%;
          height:100%;
          max-height:100vh;
          object-fit:contain;
        }

        #relatedVideos {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:18px 12px;
          width:100%;
        }

        .related-card {
          display:block;
          width:100%;
          min-width:0;
          cursor:pointer;
        }

        .related-thumb {
          position:relative;
          width:100%;
          aspect-ratio:16/9;
          overflow:hidden;
          border-radius:8px;
          background:#252525;
        }

        .related-thumb img {
          width:100%;
          height:100%;
          object-fit:cover;
          display:block;
        }

        .related-info h4 {
          color:white;
          font-size:14px;
          line-height:1.4;
          margin:8px 0 5px;
          overflow-wrap:anywhere;
        }

        .related-info p {
          color:#aaa;
          font-size:12px;
          line-height:1.5;
          margin:0 0 4px;
          overflow-wrap:anywhere;
        }

        @media(max-width:600px) {
          #relatedVideos {
            grid-template-columns:1fr;
            gap:16px;
          }

          .related-card {
            display:flex;
            align-items:flex-start;
            gap:12px;
          }

          .related-thumb {
            width:145px;
            height:82px;
            flex:0 0 145px;
          }

          .related-info {
            flex:1;
            min-width:0;
          }

          .related-info h4 {
            margin:2px 0 7px;
          }
        }
      </style>

      <section style="
        width:100%;
        max-width:1200px;
        margin:auto;
        padding:12px;
        color:white;
        min-width:0;
      ">

        <div id="playerBox">

          <video
            id="playerVideo"
            playsinline
            webkit-playsinline
            preload="metadata"
            poster="${escapeHTML(video.thumbnail_url || "")}"
          >
            <source src="${escapeHTML(video.video_url)}">
            Your browser does not support video playback.
          </video>

          <div id="leftTap" style="
            position:absolute;
            top:0;
            left:0;
            width:40%;
            height:85%;
            z-index:2;
            touch-action:pan-y;
          "></div>

          <div id="rightTap" style="
            position:absolute;
            top:0;
            right:0;
            width:40%;
            height:85%;
            z-index:2;
            touch-action:pan-y;
          "></div>

          <div id="seekFeedback" style="
            display:none;
            position:absolute;
            top:40%;
            left:50%;
            transform:translate(-50%,-50%);
            background:rgba(0,0,0,.8);
            color:white;
            padding:14px 22px;
            border-radius:30px;
            font-size:20px;
            z-index:5;
            pointer-events:none;
          "></div>

          <button id="bigPlay" style="
            position:absolute;
            top:50%;
            left:50%;
            transform:translate(-50%,-50%);
            width:70px;
            height:70px;
            border:0;
            border-radius:50%;
            background:#ff3030;
            color:white;
            font-size:30px;
            z-index:4;
            display:none;
          ">▶</button>

          <div id="playerControls" style="
            position:absolute;
            bottom:0;
            left:0;
            width:100%;
            padding:10px;
            background:linear-gradient(transparent,rgba(0,0,0,.9));
            z-index:6;
            display:none;
          ">

            <input id="seekBar"
              type="range"
              min="0"
              max="100"
              value="0"
              style="width:100%;accent-color:#ff3030;"
            >

            <div style="
              display:flex;
              align-items:center;
              gap:10px;
            ">

              <button id="playPause" style="
                background:none;
                border:0;
                color:white;
                font-size:20px;
              ">▶</button>

              <span id="videoTime" style="
                font-size:12px;
                white-space:nowrap;
              ">00:00 / 00:00</span>

              <button id="muteBtn" style="
                background:none;
                border:0;
                color:white;
                font-size:19px;
              ">🔊</button>

              <input id="volumeBar"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value="1"
                style="width:65px;accent-color:#ff3030;"
              >

              <button id="fullscreenBtn" style="
                margin-left:auto;
                background:none;
                border:0;
                color:white;
                font-size:23px;
              ">⛶</button>

            </div>
          </div>
        </div>

        <div style="padding:5px 2px;">

          <h2 style="
            margin:15px 0 8px;
            font-size:21px;
            line-height:1.4;
          ">
            ${escapeHTML(video.title)}
          </h2>

          <p style="margin:0;color:#aaa;font-size:13px;">
            ${Number(video.views || 0).toLocaleString()} views
          </p>

          <div style="
            background:#202020;
            padding:15px;
            border-radius:10px;
            margin-top:15px;
          ">
            <h3 style="margin:0 0 10px;">About this video</h3>

            <p style="
              color:#ccc;
              line-height:1.7;
              white-space:pre-wrap;
              margin:0;
            ">
              ${escapeHTML(video.description || "No description available.")}
            </p>
          </div>
        </div>

        <div style="
          border-top:1px solid #333;
          margin-top:25px;
          padding-top:15px;
        ">

          <h2 style="font-size:20px;margin:0 0 15px;">
            Related Videos
          </h2>

          <div id="relatedVideos">
            ${
              relatedVideos && relatedVideos.length
                ? relatedVideos.map(item => `
                  <article
                    class="related-card"
                    onclick="window.location.hash='watch/${encodeURIComponent(item.id)}'"
                  >
                    <div class="related-thumb">
                      <img
                        src="${escapeHTML(item.thumbnail_url || "https://placehold.co/640x360?text=Video")}"
                        alt="${escapeHTML(item.title)}"
                        loading="lazy"
                      >
                    </div>

                    <div class="related-info">
                      <h4>${escapeHTML(item.title)}</h4>
                      <p>${Number(item.views || 0).toLocaleString()} views</p>
                      <p>${escapeHTML(item.description || "No description available.")}</p>
                    </div>
                  </article>
                `).join("")
                : `<p style="color:#aaa;">No related videos available.</p>`
            }
          </div>
        </div>

        <button onclick="location.hash='home'"
          style="
            margin-top:25px;
            padding:12px 20px;
            background:#ff3030;
            color:white;
            border:0;
            border-radius:7px;
          ">
          ← Back to Home
        </button>

      </section>
    `;

    
const mainVideo = document.getElementById("playerVideo");

const player = initPlayer();

mainVideo.pause();

console.log("Starting pre-roll advertisement...");

try {
  await playPreRoll(mainVideo);
} catch (error) {
  console.error("Pre-roll failed:", error);
} finally {
  console.log("Starting main video...");

  player.unlock();
}

  } catch (error) {
    console.error("Watch Error:", error);

    app.innerHTML = `
      <div style="padding:30px;color:white;">
        <h2>Video Not Available</h2>
        <p style="color:#ff7777;">
          ${escapeHTML(error.message || "Video not found.")}
        </p>
        <button onclick="location.hash='home'">
          Back to Home
        </button>
      </div>
    `;
  }
}


// =================================
// PLAYER CONTROLS
// =================================

function initPlayer() {
  const video = document.getElementById("playerVideo");
  const bigPlay = document.getElementById("bigPlay");
  const playPause = document.getElementById("playPause");
  const seekBar = document.getElementById("seekBar");
  const videoTime = document.getElementById("videoTime");
  const muteBtn = document.getElementById("muteBtn");
  const volumeBar = document.getElementById("volumeBar");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const playerBox = document.getElementById("playerBox");
  const leftTap = document.getElementById("leftTap");
  const rightTap = document.getElementById("rightTap");
  const seekFeedback = document.getElementById("seekFeedback");
  const controls = document.getElementById("playerControls");

  let unlocked = false;

  function togglePlay() {
    if (!unlocked) return;

    if (video.paused) {
      video.play().catch(console.error);
    } else {
      video.pause();
    }
  }

  function unlock() {
    unlocked = true;

    bigPlay.disabled = false;
    controls.style.display = "block";
    bigPlay.style.display = "block";

    video.currentTime = 0;

    // Try autoplay. If blocked, the play button remains visible.
    video.play().catch(error => {
      console.log("Main video needs manual play:", error);
      bigPlay.style.display = "block";
    });
  }

  bigPlay.onclick = togglePlay;
  playPause.onclick = togglePlay;

  video.addEventListener("play", () => {
    bigPlay.style.display = "none";
    playPause.textContent = "❚❚";
  });

  video.addEventListener("pause", () => {
    if (unlocked) bigPlay.style.display = "block";
    playPause.textContent = "▶";
  });

  video.addEventListener("ended", () => {
    bigPlay.style.display = "block";
    playPause.textContent = "▶";
  });

  video.addEventListener("loadedmetadata", () => {
    videoTime.textContent =
      formatTime(0) + " / " + formatTime(video.duration);
  });

  video.addEventListener("timeupdate", () => {
    if (video.duration) {
      seekBar.value = (video.currentTime / video.duration) * 100;
    }

    videoTime.textContent =
      formatTime(video.currentTime) +
      " / " +
      formatTime(video.duration);
  });

  seekBar.addEventListener("input", () => {
    if (!unlocked || !video.duration) return;

    video.currentTime =
      (seekBar.value / 100) * video.duration;
  });

  // DOUBLE TAP SEEK

  let lastTap = 0;
  let lastDirection = 0;
  let feedbackTimer;

  function showSeekFeedback(message) {
    seekFeedback.textContent = message;
    seekFeedback.style.display = "block";

    clearTimeout(feedbackTimer);

    feedbackTimer = setTimeout(() => {
      seekFeedback.style.display = "none";
    }, 700);
  }

  function handleDoubleTap(event, direction) {
    if (!unlocked) return;

    event.preventDefault();

    const now = Date.now();

    const isDoubleTap =
      now - lastTap < 300 &&
      lastDirection === direction;

    lastTap = now;
    lastDirection = direction;

    if (isDoubleTap && Number.isFinite(video.duration)) {
      video.currentTime = Math.max(
        0,
        Math.min(video.duration, video.currentTime + direction * 10)
      );

      showSeekFeedback(
        direction > 0 ? "⏩ +10 Seconds" : "⏪ -10 Seconds"
      );
    }
  }

  leftTap.addEventListener("pointerup", event => {
    handleDoubleTap(event, -1);
  });

  rightTap.addEventListener("pointerup", event => {
    handleDoubleTap(event, 1);
  });

  // MUTE

  muteBtn.onclick = () => {
    if (!unlocked) return;

    video.muted = !video.muted;
    muteBtn.textContent = video.muted ? "🔇" : "🔊";
  };

  // VOLUME

  volumeBar.oninput = () => {
    if (!unlocked) return;

    video.volume = Number(volumeBar.value);
    video.muted = video.volume === 0;

    muteBtn.textContent = video.muted ? "🔇" : "🔊";
  };

  // FULLSCREEN

  let wasLocked = false;

  fullscreenBtn.onclick = async () => {
    if (!unlocked) return;

    try {
      if (!document.fullscreenElement) {
        if (playerBox.requestFullscreen) {
          await playerBox.requestFullscreen();
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
          return;
        }

        if (screen.orientation?.lock) {
          try {
            await screen.orientation.lock("landscape");
            wasLocked = true;
          } catch (error) {
            console.log("Landscape lock unavailable:", error);
          }
        }
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  };

  document.onfullscreenchange = () => {
    if (!document.fullscreenElement) {
      if (wasLocked && screen.orientation?.unlock) {
        screen.orientation.unlock();
        wasLocked = false;
      }
    }
  };

  video.addEventListener("error", () => {
    console.error("Video playback error:", video.error);
  });

  return { unlock };
}


// =================================
// TIME FORMAT
// =================================

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";

  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);

  return String(min).padStart(2, "0") +
    ":" +
    String(sec).padStart(2, "0");
}


// =================================
// HTML SECURITY
// =================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}
