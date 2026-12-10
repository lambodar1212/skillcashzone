
export function Navbar() {
  return `
    <nav style="
      display:flex;
      align-items:center;
      justify-content:space-between;
      gap:15px;
      padding:14px 5%;
      background:#181818;
      border-bottom:1px solid #303030;
      position:sticky;
      top:0;
      z-index:1000;
      flex-wrap:wrap;
    ">

      <!-- LOGO -->
      <a href="#home" style="
        font-size:23px;
        font-weight:800;
        color:white;
        white-space:nowrap;
      ">
        <span style="color:#ff3030;">▶</span>
        Lambix<span style="color:#ff3030;">Video</span>
      </a>

      <!-- SEARCH -->
      <div style="
        display:flex;
        flex:1;
        max-width:450px;
        min-width:150px;
      ">
        <input
          id="videoSearch"
          type="search"
          placeholder="Search videos..."
          style="
            width:100%;
            padding:11px 15px;
            border:1px solid #444;
            border-radius:25px 0 0 25px;
            background:#252525;
            color:white;
            outline:none;
          "
        >

        <button id="videoSearchBtn" style="
          padding:0 18px;
          border:1px solid #444;
          border-left:0;
          border-radius:0 25px 25px 0;
          background:#333;
          color:white;
        ">🔍</button>
      </div>

      <!-- MENU BUTTON -->
      <button id="videoMenuBtn" style="
        border:0;
        background:none;
        color:white;
        font-size:25px;
        cursor:pointer;
      ">☰</button>

      <!-- MOBILE MENU -->
      <div id="videoMobileMenu" style="
        display:none;
        width:100%;
        flex-direction:column;
        gap:0;
        background:#222;
        border-radius:8px;
        overflow:hidden;
      ">

        <a href="#home" style="padding:13px;color:white;">Home</a>
        <a href="#videos" style="padding:13px;color:white;">Videos</a>
        <a href="#popular" style="padding:13px;color:white;">Popular</a>

      </div>

    </nav>
  `;
}

export function initNavbar() {

  const btn = document.getElementById("videoMenuBtn");
  const menu = document.getElementById("videoMobileMenu");

  btn?.addEventListener("click", () => {

    const isOpen = menu.style.display === "flex";

    menu.style.display = isOpen ? "none" : "flex";

    btn.textContent = isOpen ? "☰" : "✕";

  });

  // Close menu after navigation
  menu?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      menu.style.display = "none";
      btn.textContent = "☰";
    });
  });

  // Search videos
  const searchInput = document.getElementById("videoSearch");
  const searchBtn = document.getElementById("videoSearchBtn");

  function searchVideos() {
    const query = searchInput.value.trim();

    window.dispatchEvent(
      new CustomEvent("video-search", {
        detail: { query }
      })
    );
  }

  searchBtn?.addEventListener("click", searchVideos);

  searchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      searchVideos();
    }
  });

}
