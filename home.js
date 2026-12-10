
import { supabase } from "./supabase.js";

export async function Home() {

  const app = document.getElementById("app-content");

  app.innerHTML = `
    <section style="padding:20px;color:white;">
      <h2>Explore Videos</h2>
      <p>Loading videos...</p>
    </section>
  `;

  try {

    const { data: videos, error } = await supabase
      .from("videos")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!videos || videos.length === 0) {

      app.innerHTML = `
        <div style="
          padding:30px;
          text-align:center;
          color:white;
        ">
          <h2>No Videos Available</h2>
          <p>Videos will appear here soon.</p>
        </div>
      `;

      return;
    }

    app.innerHTML = `

      <style>

        /* VIDEO GRID */

        #videoGrid {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:25px 18px;
          width:100%;
        }

        /* VIDEO CARD */

        .video-card {
          display:block !important;
          width:100% !important;
          min-width:0 !important;
          cursor:pointer;
          overflow:hidden;
        }

        /* THUMBNAIL */

        .video-thumbnail {
          display:block !important;
          width:100% !important;
          height:auto !important;
          aspect-ratio:16 / 9;
          object-fit:cover;
          border-radius:10px;
          background:#222;
        }

        /* TITLE */

        .video-title {
          display:block;
          width:100%;
          margin:10px 0 5px;
          font-size:16px;
          line-height:1.4;
          color:white;
          overflow-wrap:anywhere;
          word-break:normal;
        }

        /* INFO */

        .video-views {
          color:#aaa;
          font-size:13px;
          margin:0 0 7px;
        }

        .video-description {
          color:#999;
          font-size:13px;
          line-height:1.5;
          margin:0;
          overflow-wrap:anywhere;
        }

        /* TABLET */

        @media(max-width:900px) {
          #videoGrid {
            grid-template-columns:repeat(2,minmax(0,1fr));
            gap:20px 14px;
          }
        }

        /* MOBILE */

        @media(max-width:600px) {

          #videoGrid {
            grid-template-columns:1fr !important;
            gap:22px;
          }

          .video-card {
            display:block !important;
            width:100% !important;
          }

          .video-thumbnail {
            width:100% !important;
            aspect-ratio:16 / 9;
          }

          .video-title {
            font-size:17px;
            margin-top:9px;
          }

        }

      </style>

      <section style="
        width:100%;
        max-width:1400px;
        margin:auto;
        padding:16px;
        color:white;
        min-width:0;
      ">

        <h2 style="
          margin:5px 0 20px;
          font-size:22px;
        ">
          Explore Videos
        </h2>

        <div id="videoGrid">

          ${videos.map(video => `

            <article
              class="video-card"
              onclick="openVideo('${escapeHTML(video.id)}')"
            >

              <img
                class="video-thumbnail"
                src="${escapeHTML(video.thumbnail_url || 'https://placehold.co/640x360?text=Video')}"
                alt="${escapeHTML(video.title)}"
                loading="lazy"
              >

              <h3 class="video-title">
                ${escapeHTML(video.title)}
              </h3>

              <p class="video-views">
                ${Number(video.views || 0).toLocaleString()} views
              </p>

              <p class="video-description">
                ${escapeHTML(video.description || "")}
              </p>

            </article>

          `).join("")}

        </div>

      </section>
    `;

  } catch (error) {

    console.error("Home Error:", error);

    app.innerHTML = `
      <div style="
        padding:30px;
        color:white;
        text-align:center;
      ">
        <h2>Unable to Load Videos</h2>
        <p style="color:#ff7777;">
          ${escapeHTML(error.message)}
        </p>
      </div>
    `;

  }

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


// =================================
// OPEN VIDEO
// =================================

window.openVideo = function(id) {

  window.location.hash =
    "watch/" + encodeURIComponent(id);

};
