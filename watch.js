
import { supabase } from "./supabase.js";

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

    const { data: relatedVideos } = await supabase
      .from("videos")
      .select("*")
      .eq("status", "published")
      .neq("id", videoId)
      .order("created_at", { ascending: false })
      .limit(8);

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

        #adBox {
          position:absolute;
          inset:0;
          z-index:10;
          background:#000;
          display:none;
        }

        #adVideo {
          width:100%;
          height:100%;
          max-height:650px;
          object-fit:contain;
        }

        #adLabel {
          position:absolute;
          top:12px;
          left:12px;
          background:#222;
          color:white;
          padding:6px 10px;
          border-radius:5px;
          font-size:12px;
        }

        #adSkip {
          position:absolute;
          right:10px;
          bottom:55px;
          background:#222;
          color:white;
          border:1px solid white;
          padding:10px 15px;
          border-radius:5px;
          display:none;
          cursor:pointer;
        }

        #adClick {
          position:absolute;
          left:10px;
          bottom:55px;
          background:#ff3030;
          color:white;
          border:0;
          padding:10px 15px;
          border-radius:5px;
          display:none;
          cursor:pointer;
        }

        #playerBox:fullscreen {
          width:100vw;
          height:100vh;
          border-radius:0;
          display:flex;
          align-items:center;
          justify-content:center;
        }

        #playerBox:fullscreen #playerVideo,
        #playerBox:fullscreen #adVideo {
          width:100%;
          height:100%;
          max-height:100vh;
          object-fit:contain;
        }

        #relatedVideos {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:18px 12px;
        }

        .related-card {
          min-width:0;
          cursor:pointer;
        }

        .related-thumb {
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
        }

        .related-info h4 {
          color:white;
          font-size:14px;
          line-height:1.4;
          margin:8px 0 5px;
        }

        .related-info p {
          color:#aaa;
          font-size:12px;
          margin:0 0 4px;
        }

        @media(max-width:600px) {
          #relatedVideos {
            grid-template-columns:1fr;
          }

          .related-card {
            display:flex;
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
        }
      </style>

      <section style="max-width:1200px;margin:auto;padding:12px;color:white;">

        <div id="playerBox">

          <video id="playerVideo"
            playsinline webkit-playsinline
            preload="metadata"
            poster="${escapeHTML(video.thumbnail_url || "")}">
            <source src="${escapeHTML(video.video_url)}">
          </video>

          <div id="adBox">

            <video id="adVideo"
              playsinline
              webkit-playsinline
              preload="auto">
            </video>

            <span id="adLabel">ADVERTISEMENT</span>

            <button id="adClick">Visit Website ↗</button>

            <button id="adSkip">Skip Ad</button>

            <div id="adCountdown" style="
              position:absolute;
              left:12px;
              bottom:15px;
              color:white;
              font-size:13px;
              background:#222;
              padding:7px 10px;
              border-radius:5px;">
              Advertisement
            </div>

          </div>

          <div id="leftTap" style="
            position:absolute;top:0;left:0;
            width:40%;height:85%;z-index:2;">
          </div>

          <div id="rightTap" style="
            position:absolute;top:0;right:0;
            width:40%;height:85%;z-index:2;">
          </div>

          <div id="seekFeedback" style="
            display:none;position:absolute;
            top:40%;left:50%;
            transform:translate(-50%,-50%);
            background:#222;padding:14px;
            border-radius:20px;z-index:5;">
          </div>

          <button id="bigPlay" style="
            position:absolute;top:50%;left:50%;
            transform:translate(-50%,-50%);
            width:70px;height:70px;
            border:0;border-radius:50%;
            background:#ff3030;color:white;
            font-size:30px;z-index:4;
            display:none;">▶</button>

          <div id="playerControls" style="
            position:absolute;bottom:0;left:0;
            width:100%;padding:10px;
            background:linear-gradient(transparent,#000);
            z-index:6;display:none;">

            <input id="seekBar" type="range"
              min="0" max="100" value="0"
              style="width:100%;accent-color:red;">

            <div style="display:flex;align-items:center;gap:10px;">

              <button id="playPause"
                style="background:none;border:0;color:white;">▶</button>

              <span id="videoTime" style="font-size:12px;">00:00 / 00:00</span>

              <button id="muteBtn"
                style="background:none;border:0;color:white;">🔊</button>

              <input id="volumeBar" type="range"
                min="0" max="1" step="0.05" value="1"
                style="width:65px;">

              <button id="fullscreenBtn"
                style="margin-left:auto;background:none;border:0;color:white;font-size:23px;">⛶</button>

            </div>
          </div>

        </div>

        <h2 style="margin-top:15px;">
          ${escapeHTML(video.title || "Untitled Video")}
        </h2>

        <p style="color:#aaa;font-size:13px;">
          ${Number(video.views || 0).toLocaleString()} views
        </p>

        <div style="background:#202020;padding:15px;border-radius:10px;margin-top:15px;">
          <h3>About this video</h3>
          <p style="color:#ccc;white-space:pre-wrap;">
            ${escapeHTML(video.description || "No description available.")}
          </p>
        </div>

        <h2 style="margin-top:25px;">Related Videos</h2>

        <div id="relatedVideos">
          ${
            relatedVideos?.length
            ? relatedVideos.map(item => `
              <article class="related-card"
                onclick="location.hash='watch/${encodeURIComponent(item.id)}'">

                <div class="related-thumb">
                  <img src="${escapeHTML(item.thumbnail_url || "https://placehold.co/640x360?text=Video")}"
                    loading="lazy">
                </div>

                <div class="related-info">
                  <h4>${escapeHTML(item.title || "Untitled")}</h4>
                  <p>${Number(item.views || 0).toLocaleString()} views</p>
                </div>

              </article>
            `).join("")
            : `<p>No related videos available.</p>`
          }
        </div>

        <button onclick="location.hash='home'"
          style="margin-top:25px;padding:12px 20px;background:#ff3030;color:white;border:0;border-radius:7px;">
          ← Back to Home
        </button>

      </section>
    `;

    // PLAYER ELEMENTS
    const videoEl = document.getElementById("playerVideo");
    const adVideo = document.getElementById("adVideo");
    const adBox = document.getElementById("adBox");
    const adSkip = document.getElementById("adSkip");
    const adClick = document.getElementById("adClick");
    const adCountdown = document.getElementById("adCountdown");
    const bigPlay = document.getElementById("bigPlay");
    const controls = document.getElementById("playerControls");

    let adPlaying = false;
    let adFinished = false;
    let skipAllowed = false;
    let unlocked = false;
    let adDestination = "";

    // =================================
    // LOAD AND PLAY AD
    // =================================

    async function startAdvertisement() {

      const { data: ads, error } = await supabase
        .from("ads")
        .select("*")
        .eq("status", "active")
        .limit(1);

      if (error) {
        console.error("Ad loading error:", error);
        return playMainVideo();
      }

      if (!ads || ads.length === 0) {
        console.log("No active ads found");
        return playMainVideo();
      }

      const ad = ads[0];

      if (!ad.video_url) {
        return playMainVideo();
      }

      adPlaying = true;
      adFinished = false;
      skipAllowed = false;

      adDestination = ad.click_url || "";

      adBox.style.display = "block";
      videoEl.pause();

      controls.style.display = "none";
      bigPlay.style.display = "none";

      adVideo.src = ad.video_url;
      adVideo.currentTime = 0;
      adVideo.controls = false;

      adClick.style.display = adDestination ? "block" : "none";

      adSkip.style.display = "none";
      adCountdown.textContent = "Advertisement starting...";

      adVideo.onloadedmetadata = async () => {
        try {
          await adVideo.play();
        } catch (err) {
          console.log("Ad autoplay blocked:", err);
          adCountdown.textContent = "Tap to play advertisement";
          adCountdown.style.cursor = "pointer";

          adCountdown.onclick = () => {
            adVideo.play().catch(console.error);
          };
        }
      };

      adVideo.ontimeupdate = () => {
        const current = adVideo.currentTime;
        const duration = adVideo.duration;

        if (current >= 5 && !skipAllowed) {
          skipAllowed = true;
          adSkip.style.display = "block";
          adSkip.textContent = "Skip Ad →";
        }

        if (!skipAllowed) {
          adCountdown.textContent =
            "Advertisement • Skip in " + Math.max(0, Math.ceil(5 - current)) + "s";
        } else if (Number.isFinite(duration)) {
          adCountdown.textContent =
            "Advertisement • " + Math.ceil(Math.max(0, duration - current)) + "s remaining";
        }
      };

      adVideo.onended = () => {
        finishAdvertisement();
      };

      adVideo.onerror = () => {
        console.error("Advertisement playback failed");
        finishAdvertisement();
      };
    }

    function finishAdvertisement() {
      if (adFinished) return;

      adFinished = true;
      adPlaying = false;

      adVideo.pause();
      adVideo.removeAttribute("src");
      adVideo.load();

      adBox.style.display = "none";

      playMainVideo();
    }

    adSkip.onclick = () => {
      if (skipAllowed && adPlaying) {
        finishAdvertisement();
      }
    };

    adClick.onclick = () => {
      if (adDestination) {
        window.open(adDestination, "_blank", "noopener,noreferrer");
      }
    };

    // =================================
    // MAIN VIDEO
    // =================================

    function playMainVideo() {
      unlocked = true;

      controls.style.display = "block";

      videoEl.currentTime = 0;

      videoEl.play().catch(err => {
        console.log("Main video needs manual play:", err);
        bigPlay.style.display = "block";
      });
    }

    function togglePlay() {
      if (!unlocked || adPlaying) return;

      if (videoEl.paused) {
        videoEl.play().catch(console.error);
      } else {
        videoEl.pause();
      }
    }

    bigPlay.onclick = togglePlay;
    document.getElementById("playPause").onclick = togglePlay;

    videoEl.onplay = () => {
      bigPlay.style.display = "none";
      document.getElementById("playPause").textContent = "❚❚";
    };

    videoEl.onpause = () => {
      if (unlocked && !videoEl.ended) {
        bigPlay.style.display = "block";
      }
      document.getElementById("playPause").textContent = "▶";
    };

    // =================================
    // SEEK AND TIME
    // =================================

    const seekBar = document.getElementById("seekBar");
    const videoTime = document.getElementById("videoTime");

    videoEl.onloadedmetadata = updateTime;
    videoEl.ontimeupdate = () => {
      if (videoEl.duration) {
        seekBar.value = videoEl.currentTime / videoEl.duration * 100;
      }
      updateTime();
    };

    function updateTime() {
      videoTime.textContent =
        formatTime(videoEl.currentTime) + " / " +
        formatTime(videoEl.duration);
    }

    seekBar.oninput = () => {
      if (unlocked && videoEl.duration) {
        videoEl.currentTime =
          seekBar.value / 100 * videoEl.duration;
      }
    };

    // =================================
    // DOUBLE TAP SEEK
    // =================================

    let lastTap = 0;
    let lastDirection = 0;
    let feedbackTimer;

    function doubleTap(event, direction) {
      if (!unlocked || adPlaying) return;

      const now = Date.now();

      if (now - lastTap < 300 && lastDirection === direction) {
        videoEl.currentTime = Math.max(
          0,
          Math.min(videoEl.duration || 0,
            videoEl.currentTime + direction * 10)
        );

        const feedback = document.getElementById("seekFeedback");
        feedback.textContent = direction > 0 ? "⏩ +10 Seconds" : "⏪ -10 Seconds";
        feedback.style.display = "block";

        clearTimeout(feedbackTimer);

        feedbackTimer = setTimeout(() => {
          feedback.style.display = "none";
        }, 700);
      }

      lastTap = now;
      lastDirection = direction;
    }

    document.getElementById("leftTap").onclick = e => doubleTap(e, -1);
    document.getElementById("rightTap").onclick = e => doubleTap(e, 1);

    // =================================
    // VOLUME
    // =================================

    const muteBtn = document.getElementById("muteBtn");
    const volumeBar = document.getElementById("volumeBar");

    muteBtn.onclick = () => {
      if (!unlocked) return;

      videoEl.muted = !videoEl.muted;
      muteBtn.textContent = videoEl.muted ? "🔇" : "🔊";
    };

    volumeBar.oninput = () => {
      if (!unlocked) return;

      videoEl.volume = Number(volumeBar.value);
      videoEl.muted = videoEl.volume === 0;

      muteBtn.textContent = videoEl.muted ? "🔇" : "🔊";
    };

    // =================================
    // FULLSCREEN
    // =================================

    document.getElementById("fullscreenBtn").onclick = async () => {
      const box = document.getElementById("playerBox");

      try {
        if (!document.fullscreenElement) {
          if (box.requestFullscreen) {
            await box.requestFullscreen();
          } else if (videoEl.webkitEnterFullscreen) {
            videoEl.webkitEnterFullscreen();
          }
        } else {
          await document.exitFullscreen();
        }
      } catch (err) {
        console.error("Fullscreen error:", err);
      }
    };

    // START AD SYSTEM
    await startAdvertisement();

  } catch (error) {
    console.error("Watch Error:", error);

    app.innerHTML = `
      <div style="padding:30px;color:white;">
        <h2>Video Not Available</h2>
        <p>${escapeHTML(error.message)}</p>
        <button onclick="location.hash='home'">Back to Home</button>
      </div>
    `;
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "00:00";

  const min = Math.floor(seconds / 60);
  const sec = Math.floor(seconds % 60);

  return String(min).padStart(2, "0") + ":" +
    String(sec).padStart(2, "0");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}
