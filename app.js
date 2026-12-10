
import { Navbar, initNavbar } from "./navbar.js";
import { Home } from "./home.js";
import { Watch } from "./watch.js";

document.addEventListener("DOMContentLoaded", () => {

  const navbar = document.getElementById("navbar");
  const content = document.getElementById("app-content");

  navbar.innerHTML = Navbar();
  initNavbar();

  let navigating = false;

  async function navigate() {

    if (navigating) return;

    navigating = true;

    const hash = location.hash || "#home";

    // हर पेज बदलने पर ऊपर स्क्रॉल
    window.scrollTo(0, 0);

    try {

      if (hash.startsWith("#watch/")) {

        const videoId = decodeURIComponent(
          hash.substring(7)
        );

        await Watch(videoId);

      } else {

        await Home();

      }

      // नया कंटेंट लोड होने के बाद ऊपर
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant"
      });

    } catch (error) {

      console.error("Navigation Error:", error);

    } finally {

      navigating = false;

    }

  }

  window.addEventListener("hashchange", navigate);

  navigate();

});
