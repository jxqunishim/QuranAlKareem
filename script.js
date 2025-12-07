// =======================
// ELEMENT REFERENCES
// =======================
const surahSelect = document.getElementById("surahSelect");
const translationSelect = document.getElementById("translationSelect");
const tafsirSelect = document.getElementById("tafsirSelect");
const themeSelect = document.getElementById("themeSelect");
const textSizeSelect = document.getElementById("textSizeSelect");
const reciterSelect = document.getElementById("reciterSelect");
const autoplayToggle = document.getElementById("autoplayToggle");
const ayahContainer = document.getElementById("ayahContainer");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const viewBookmarksBtn = document.getElementById("viewBookmarksBtn");
const bookmarkList = document.getElementById("bookmarkList");
const mainTitle = document.getElementById("mainTitle");

// =======================
// GLOBAL STATE
// =======================
let surahList = [];
let currentAyahs = [];
let currentReciter = "ar.alafasy";
let bookmarks = JSON.parse(localStorage.getItem("quranBookmarks") || "[]");
let audio = new Audio();

// =======================
// LOAD SURAH LIST
// =======================
fetch("https://api.alquran.cloud/v1/surah")
  .then(res => res.json())
  .then(data => {
    surahList = data.data;
    surahList.forEach(surah => {
      const option = document.createElement("option");
      option.value = surah.number;
      option.textContent = `${surah.number}. ${surah.englishName}`;
      surahSelect.appendChild(option);
    });
  });

// =======================
// LOAD SURAH AYAH, TRANSLATION, TAFSIR
// =======================
function loadSurah() {
  const surahNumber = surahSelect.value;
  const translation = translationSelect.value;
  const tafsir = tafsirSelect.value;

  const arabicApi = `https://api.alquran.cloud/v1/surah/${surahNumber}/${currentReciter}`;
  const translationApi = `https://api.alquran.cloud/v1/surah/${surahNumber}/${translation}`;
  const tafsirApi = `https://api.alquran.cloud/v1/surah/${surahNumber}/${tafsir}`;

  Promise.all([
    fetch(arabicApi),
    fetch(translationApi),
    fetch(tafsirApi)
  ])
    .then(responses => Promise.all(responses.map(r => r.json())))
    .then(([arabicData, transData, tafsirData]) => {
      ayahContainer.innerHTML = "";
      currentAyahs = arabicData.data.ayahs;

      currentAyahs.forEach((ayah, i) => {
        const transText = transData.data.ayahs[i].text;
        const tafsirText = tafsirData.data.ayahs[i].text;
        const isBookmarked = bookmarks.some(
          b => b.surah == surahNumber && b.ayah == ayah.numberInSurah
        );

        const p = document.createElement("p");
        p.id = `ayah-${i}`;

        p.innerHTML = `
          <b>${ayah.numberInSurah}</b> - ${ayah.text}
          <button class="audio-btn" onclick="playAyah(${i})">🔊</button>
          <button class="audio-btn" onclick="toggleBookmark(${surahNumber}, ${ayah.numberInSurah})">
            ${isBookmarked ? "⭐" : "☆"}
          </button>

          <br>
          <span style="direction:ltr; font-size:16px; color:gray;">
            ${transText}
          </span>

          <br>
          <span style="direction:ltr; font-size:14px; color:#6aa;">
            <b>Tafsir:</b> ${tafsirText}
          </span>
        `;

        ayahContainer.appendChild(p);
      });
    });
}

// =======================
// BOOKMARK SYSTEM
// =======================
function toggleBookmark(surah, ayah) {
  const index = bookmarks.findIndex(b => b.surah == surah && b.ayah == ayah);

  if (index >= 0) bookmarks.splice(index, 1);
  else bookmarks.push({ surah, ayah });

  localStorage.setItem("quranBookmarks", JSON.stringify(bookmarks));
  loadSurah();
}

viewBookmarksBtn.onclick = () => {
  bookmarkList.innerHTML = "";
  bookmarkList.style.display =
    bookmarkList.style.display === "none" ? "block" : "none";

  bookmarks.forEach(b => {
    const div = document.createElement("div");
    div.className = "bookmark-item";
    div.textContent = `Surah ${b.surah} — Ayah ${b.ayah}`;
    div.onclick = () => {
      surahSelect.value = b.surah;
      loadSurah();
      setTimeout(() => {
        document
          .getElementById(`ayah-${b.ayah - 1}`)
          .scrollIntoView({ behavior: "smooth" });
      }, 400);
    };
    bookmarkList.appendChild(div);
  });
};

// =======================
// AUDIO + AUTO-PLAY
// =======================
function playAyah(i) {
  const audioUrl = currentAyahs[i].audio;
  audio.src = audioUrl;
  audio.play();

  if (autoplayToggle.checked) {
    audio.onended = () => {
      if (i + 1 < currentAyahs.length) playAyah(i + 1);
    };
  }
}

// =======================
// SEARCH SYSTEM
// =======================
searchInput.addEventListener("input", () => {
  const val = searchInput.value.trim().toLowerCase();
  searchResults.innerHTML = "";
  if (val === "") {
    searchResults.style.display = "none";
    return;
  }

  searchResults.style.display = "block";

  // Search surah names
  surahList.forEach(surah => {
    if (surah.englishName.toLowerCase().includes(val)) {
      const div = document.createElement("div");
      div.className = "search-item";
      div.textContent = `Surah ${surah.number}: ${surah.englishName}`;
      div.onclick = () => {
        surahSelect.value = surah.number;
        loadSurah();
        searchResults.style.display = "none";
      };
      searchResults.appendChild(div);
    }
  });

  // Search Arabic + translation + tafsir
  currentAyahs.forEach((ayah, i) => {
    const arabic = ayah.text.toLowerCase();
    const spans = document.querySelectorAll(`#ayah-${i} span`);
    let trans = "";
    let tafsir = "";

    if (spans.length >= 2) {
      trans = spans[0].innerText.toLowerCase();
      tafsir = spans[1].innerText.toLowerCase();
    }

    if (arabic.includes(val) || trans.includes(val) || tafsir.includes(val)) {
      const div = document.createElement("div");
      div.className = "search-item";
      div.textContent =
        `Ayah ${ayah.numberInSurah}: ${ayah.text.slice(0, 40)}...`;
      div.onclick = () => {
        document
          .getElementById(`ayah-${i}`)
          .scrollIntoView({ behavior: "smooth" });
        searchResults.style.display = "none";
      };
      searchResults.appendChild(div);
    }
  });
});

// =======================
// SETTINGS EVENT LISTENERS
// =======================
themeSelect.addEventListener("change", () => {
  document.body.setAttribute("data-theme", themeSelect.value);

  mainTitle.style.color =
    themeSelect.value === "dark" ? "#fff" : "#222";
});

textSizeSelect.addEventListener("change", () => {
  document.documentElement.style.setProperty(
    "--text-size",
    textSizeSelect.value
  );
});

reciterSelect.addEventListener("change", () => {
  currentReciter = reciterSelect.value;
  loadSurah();
});

surahSelect.addEventListener("change", loadSurah);
translationSelect.addEventListener("change", loadSurah);
tafsirSelect.addEventListener("change", loadSurah);
