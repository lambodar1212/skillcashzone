
import { supabase } from "./supabase.js";

export async function playPreRoll(mainVideo) {
  const playerBox = document.getElementById("playerBox");

  if (!playerBox || !mainVideo) {
    console.error("Ad Error: Player not found.");
    return false;
  }

  mainVideo.pause();

  // Fetch latest active advertisement
  let ad;

  try {
    const { data, error } = await supabase
      .from("video_ads")
      .select("id,title,video_url,click_url,status,skip_after")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    ad = data;

    console.log("ACTIVE AD:", ad);

  } catch (error) {
    console.error("Ad database error:", error);
    return false;
  }

  if (!ad || !ad.video_url) {
    console.log("No active advertisement.");
    return false;
  }

  return new Promise(resolve => {
    let finished = false;
    let impressionTracked = false;
    let started = false;

    const skipAfter = Math.max(
      0,
      Number(ad.skip_after ?? 5)
    );

    const controls = document.getElementById("playerControls");
    const bigPlay = document.getElementById("bigPlay");

    if (controls) controls.style.display = "none";
    if (bigPlay) bigPlay.style.display = "none";

    // Create advertisement overlay
    const overlay = document.createElement("div");

    overlay.id = "preRollAd";

    overlay.style.cssText = `
      position:absolute;
      inset:0;
      width:100%;
      height:100%;
      background:#000;
      z-index:99999;
      display:flex;
      align-items:center;
      justify-content:center;
    `;

    overlay.innerHTML = `
      <video
        id="adVideo"
        playsinline
        webkit-playsinline
        muted
        autoplay
        preload="auto"
        style="
          width:100%;
          height:100%;
          object-fit:contain;
          background:#000;
        ">
      </video>

      <div style="
        position:absolute;
        top:12px;
        left:12px;
        background:#222;
        color:white;
        padding:8px 12px;
        border-radius:5px;
        font-size:13px;
        z-index:2;
      ">
        Advertisement
      </div>

      <div id="adTimer" style="
        position:absolute;
        bottom:18px;
        left:12px;
        background:#222;
        color:white;
        padding:10px;
        border-radius:5px;
        font-size:13px;
        z-index:2;
      ">
        Loading advertisement...
      </div>

      <button id="startAd" style="
        position:absolute;
        top:50%;
        left:50%;
        transform:translate(-50%,-50%);
        padding:14px 20px;
        background:#ff3030;
        color:white;
        border:0;
        border-radius:7px;
        display:none;
        z-index:5;
      ">
        ▶ Play Advertisement
      </button>

      <button id="skipAd" style="
        position:absolute;
        right:12px;
        bottom:18px;
        padding:10px 15px;
        background:#333;
        color:white;
        border:1px solid white;
        border-radius:5px;
        display:none;
        z-index:5;
      ">
        Skip Ad →
      </button>

      <a id="adClick"
        target="_blank"
        rel="noopener noreferrer"
        style="
          position:absolute;
          top:12px;
          right:12px;
          color:white;
          background:#222;
          padding:8px 12px;
          border-radius:5px;
          text-decoration:none;
          font-size:12px;
          z-index:5;
        ">
        Visit Advertiser ↗
      </a>
    `;

    playerBox.appendChild(overlay);

    const adVideo = overlay.querySelector("#adVideo");
    const timer = overlay.querySelector("#adTimer");
    const skipButton = overlay.querySelector("#skipAd");
    const startButton = overlay.querySelector("#startAd");
    const clickLink = overlay.querySelector("#adClick");

    adVideo.muted = true;
    adVideo.playsInline = true;

    // Tracking
    async function track(type) {
      try {
        const { error } = await supabase
          .from("video_ad_stats")
          .insert({
            ad_id: ad.id,
            event_type: type
          });

        if (error) {
          console.error("Ad tracking error:", error);
        }
      } catch (error) {
        console.error("Tracking error:", error);
      }
    }

    function trackImpression() {
      if (impressionTracked) return;

      impressionTracked = true;
      track("impression");
    }

    // Finish advertisement
    function finishAd(reason) {
      if (finished) return;

      finished = true;

      clearTimeout(loadTimeout);

      if (reason) track(reason);

      adVideo.pause();
      adVideo.removeAttribute("src");
      adVideo.load();

      overlay.remove();

      console.log("Advertisement finished:", reason);

      resolve(true);
    }

    // Video loading
    adVideo.addEventListener("loadedmetadata", () => {
      console.log("Ad metadata loaded:", adVideo.duration);
      timer.textContent = "Advertisement ready";
    });

    adVideo.addEventListener("canplay", () => {
      console.log("Ad video can play.");

      if (!started) {
        startAutoplay();
      }
    });

    // Actual playback started
    adVideo.addEventListener("playing", () => {
      started = true;

      startButton.style.display = "none";

      timer.textContent = "Advertisement playing";

      trackImpression();

      console.log("Advertisement is playing.");
    });

    // Skip countdown
    adVideo.addEventListener("timeupdate", () => {
      if (finished) return;

      if (adVideo.currentTime >= skipAfter) {
        skipButton.style.display = "block";
        timer.textContent = "You can skip this ad";
      } else {
        const remaining = Math.max(
          0,
          Math.ceil(skipAfter - adVideo.currentTime)
        );

        timer.textContent = `Skip available in ${remaining}s`;
      }
    });

    // Completed
    adVideo.addEventListener("ended", () => {
      finishAd("completed");
    });

    // Playback error
    adVideo.addEventListener("error", () => {
      console.error("Ad video error:", {
        code: adVideo.error?.code,
        message: adVideo.error?.message,
        url: ad.video_url
      });

      timer.textContent = "Advertisement unavailable";

      finishAd("error");
    });

    // Skip
    skipButton.onclick = () => {
      finishAd("skip");
    };

    // Manual play
    startButton.onclick = async () => {
      try {
        adVideo.muted = true;
        await adVideo.play();

        console.log("Manual ad playback started.");

      } catch (error) {
        console.error("Manual ad playback failed:", error);

        timer.textContent = "Unable to play advertisement";
      }
    };

    // Advertiser click
    if (ad.click_url) {
      clickLink.href = ad.click_url;

      clickLink.addEventListener("click", () => {
        track("click");
      });
    } else {
      clickLink.style.display = "none";
    }

    // Autoplay
    async function startAutoplay() {
      if (finished || started) return;

      try {
        adVideo.muted = true;

        await adVideo.play();

        console.log("Ad autoplay started.");

      } catch (error) {
        console.warn("Ad autoplay blocked:", error);

        startButton.style.display = "block";
        timer.textContent = "Tap to start advertisement";
      }
    }

    // Fallback if video doesn't load
    const loadTimeout = setTimeout(() => {
      if (!started && !finished) {
        console.error("Ad loading timeout.");

        timer.textContent = "Advertisement loading failed";

        finishAd("error");
      }
    }, 15000);

    // Load video
    console.log("Loading ad URL:", ad.video_url);

    adVideo.src = ad.video_url;
    adVideo.load();

    // Try autoplay
    startAutoplay();
  });
}
