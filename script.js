/*
https://styles.trailsta.sh/maptiler-toner.json
https://styles.trailsta.sh/fiord-color.json
*/
// код карты

let allPoints = [];
let activePoints = JSON.parse(localStorage.getItem("activePoints") || "[]");
let markers = [];
let userMarker = null;
let userLocation = [69.629393, 42.348473];
let routeLayerId = null;
const hexColors = [
  "#000", // 0 локация
  "#aeddbd", // 1 трава
  "#fff", // 2 здания
  "#000", // 3 маркеры points
  "#004e72", // 4 ползователская локация
  "#eeeeec", // 5 цвет текста дорог
  "#eeeeec", // 6 цвет текста дорог обводка
  "#526972", // 7 дороги
  "#526972", // 8 обводка дорог
  "#d54e26", // 9 маршрут
];

/* Loading points.js */
const SUPABASE_URL = "https://jnrtxexsnpmmnvjaexyx.supabase.co";
const SUPABASE_KEY = "sb_publishable_RBWmPMHOV21G7e8KXzNTog_5h04i1xU";


const supabaseq = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

async function loadPointsAsync() {
    try {
        const COORDS_URL = "https://jnrtxexsnpmmnvjaexyx.supabase.co/storage/v1/object/sign/coMap/coords.json?token=eyJraWQiOiIxM2ExOGM2Ny1lZDQzLTQ3MDUtOWI5ZS03ZDE5YjA5OWY0YjUiLCJhbGciOiJFUzI1NiJ9.eyJ1cmwiOiJjb01hcC9jb29yZHMuanNvbiIsInNjb3BlIjoiZG93bmxvYWQiLCJpYXQiOjE3OTY5MjM5OTUsImV4cCI6MTgyODQ1OTk5NX0.BieAQoc8Y8HKBe_-q6SykDFQoTyTgIUU79VgpsycfiXjPszg9CPiLRwmiuBq9J9WmVzDplS9G-99JN67rGar3w";

        const response = await fetch(COORDS_URL, {
            headers: {
                Authorization: `Bearer ${SUPABASE_KEY}`,
                apikey: SUPABASE_KEY
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const coords = await response.json();

        console.log("Координаты загружены:", coords);

        return coords;

    } catch (error) {
        console.error("Ошибка загрузки координат:", error);
        return [];
    }
}

/* Loading points.js*/

/* Инициализация MapLibre */
const map = new maplibregl.Map({
  container: "map",
style: "mapstyle/map26.json"
,
  center: [69.5869, 42.3417],
  zoom: 10,
  pitch: 40,
  maxPitch: 85,
  bearing: -20,
  antialias: true,
  renderWorldCopies: true,


});

map.addControl(new maplibregl.NavigationControl(), "bottom-right");

map.on("style.load", () => {
  map.setProjection({ type: "globe" });
});

document.getElementById("project").addEventListener("click", () => {
  const currentProjection = map.getProjection();
  map.setProjection({
    type: currentProjection.type === "globe" ? "mercator" : "globe",
  });
});
/* Инициализация MapLibre */

/* Search */
////////////////
/* Search end */

/* Menu buttons */
document.addEventListener("DOMContentLoaded", () => {
  const checkbox = document.querySelector('#menuToggle input[type="checkbox"]');
  if (!checkbox) {
    console.warn("checkbox внутри #menuToggle не найден");
    return;
  }

  checkbox.addEventListener("change", () => {
   // const controlPanel = document.getElementById("controlPanel");
   // const searchPanel = document.getElementById("search-panel");
   // const glass = document.querySelector(".glass-container");
   // const glassContainer = document.querySelector(".glass-radio-group");

 /*   if (controlPanel) controlPanel.classList.toggle("active");
    if (searchPanel) searchPanel.classList.toggle("searchActive");
    if (glass) glass.classList.toggle("glass-container-active");*/
  /*  if (glassContainer)
      glassContainer.classList.toggle("glass-radio-group-active");*/
  });
});

/* Menu buttons END*/

/* Local Stroage */
function saveActivePoints() {
  localStorage.setItem("activePoints", JSON.stringify(activePoints));
}
function clearActivePoints() {
  activePoints = [];
  localStorage.removeItem("activePoints");
  renderMarkers();
  renderFilterList(allPoints);
}
/* Local Stroage END*/

/* Popup */
////////////////
/* Popup END */

/* category */
////////////////
/*Caterogory END*/

/* Location */
//////////////////
/* Location  END*/

/*Menu filter */
document.getElementById("filterBtn").onclick = () => {
  renderFilterList(allPoints);
  openModal("filterModal");
};

function renderFilterList(data) {
  const list = document.getElementById("filterList");
  list.innerHTML = "";
  data.forEach((p) => {
    const div = document.createElement("div");
    div.className = "point-item";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = activePoints.some((a) => a.lat === p.lat && a.lon === p.lon);
    cb.onchange = () => {
      if (cb.checked) {
        if (!activePoints.some((a) => a.lat === p.lat && a.lon === p.lon))
          activePoints.push(p);
      } else {
        activePoints = activePoints.filter(
          (a) => !(a.lat === p.lat && a.lon === p.lon),
        );
      }
      saveActivePoints();
      renderMarkers();
    };
    const lbl = document.createElement("label");
    lbl.innerText = `${p.name} - ${p.description}`;
    lbl.style.marginLeft = "8px";
    div.append(cb, lbl);
    list.appendChild(div);
  });
}

document.getElementById("filterSearch").addEventListener("input", (e) => {
  let text = e.target.value.toLowerCase();
  let filtered = allPoints.filter(
    (p) =>
      p.name.toLowerCase().includes(text) ||
      p.description.toLowerCase().includes(text),
  );
  renderFilterList(filtered);
});
document.getElementById("resetFilterBtn").onclick = () => {
  if (confirm("Сбросить все выбранные точки ?")) clearActivePoints();
};
/*Menu filter END*/

/* Camera button */
document.getElementById("cameraBtn").onclick = () => {
  const list = document.getElementById("cameraList");
  list.innerHTML = "";
  activePoints.forEach((p) => {
    const div = document.createElement("div");
    div.className = "point-item";
    div.innerText = `${p.name} - ${p.description}`;
    div.onclick = () => {
      map.flyTo({ center: [p.lon, p.lat], zoom: 15 });
      closeModal("cameraModal");
    };
    list.appendChild(div);
  });
  openModal("cameraModal");
};
/* Camera button END*/

/* textScan */
document.getElementById("textScan").onclick = () => {
    const modal = document.getElementById("searchModal");
    const contents = modal.querySelector(".modal-contents");

    modal.style.display = "block";

    requestAnimationFrame(() => {
        modal.classList.add("active");
        contents.classList.add("active");
    });
};
document.getElementById("okBtn").onclick = () => {

    const text = document.getElementById("searchText").value;

    if (!text) return;


     document.getElementById("searchText").value = ""; // очистить
    document.getElementById("searchModal").style.display = "none";

    // Здесь вставляется ВЕСЬ ваш код поиска,
    // начиная с:
    // const matches = text.match(...)

  // Ищем коды
  const matches = text.match(
    /(ОВН|OVN|ЛУ|LU|П|P)\s*-?\s*\d+/gi
  );

  console.log(matches);

  if (!matches) {
    showAlert("Ничего не найдено");
  //  alert("Ничего не найдено");
    return;
  }

  // Нормализация
  function normalizeCode(str) {

    let code = str.toUpperCase();

    // Кириллица -> латиница
    code = code.replace(/ОВН/g, "OVN");
    code = code.replace(/ЛУ/g, "LU");

    // П -> P
    code = code.replace(/^П/g, "P");

    // убрать -
    code = code.replace(/-/g, " ");

    // убрать двойные пробелы
    code = code.replace(/\s+/g, " ").trim();

    return code;
  }

  let added = 0;

  matches.forEach(match => {

    const searchCode = normalizeCode(match);

    console.log("SEARCH:", searchCode);

    const point = allPoints.find(p => {

      const pointCode = normalizeCode(p.name);

      console.log(pointCode);

      return pointCode === searchCode;
    });

    if (point) {

      const exists = activePoints.some(
        p => normalizeCode(p.name) === searchCode
      );

      if (!exists) {
        activePoints.push(point);
        added++;
      }
    }
  });

  localStorage.setItem(
    "activePoints",
    JSON.stringify(activePoints)
  );

  renderMarkers();
  renderFilterList(allPoints);
showAlert(`Добавлено: ${added}`);
//  alert(`Добавлено: ${added}`);
};

document.getElementById("cancelBtn").onclick = () => {
    const modal = document.getElementById("searchModal");
    const contents = modal.querySelector(".modal-contents");

    modal.classList.remove("active");
    contents.classList.remove("active");

    setTimeout(() => {
        modal.style.display = "none";
        document.getElementById("searchText").value = "";
    }, 350);
};
/* textScan END */

/* Style */
/* Style END */

/*Scan */
/*Scan END*/

/* Luch */
/* Luch END */
/*
loadPointsAsync().then((data) => {
  allPoints = data;
  renderMarkers();
  //document.getElementById("loadingScreen").classList.add("hidden");
 // setTimeout(() => document.getElementById("loadingScreen").remove(), 10000);
setTimeout(() => {
  const el = document.querySelector(".gggg");
  if (!el) return;
  el.classList.add("hide");
  setTimeout(() => el.remove(), 500);
}, 3000);


});
*/
const slider = document.getElementById("bottomSlider");

const slides = [
    document.getElementById("bottomBar"),
    document.getElementById("controlPanel"),
    document.getElementById("search-panel")
];

const dots = document.querySelectorAll("#sliderDots .dot");

let currentSlide = 0;

function showSlide(index) {

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {

        slide.classList.remove("active", "prev", "next");

        if (i === currentSlide) {
            slide.classList.add("active");
        } 
        else if (i < currentSlide) {
            slide.classList.add("prev");
        } 
        else {
            slide.classList.add("next");
        }

    });

    // Обновление точек
    dots.forEach((dot, i) => {
        dot.classList.toggle("active", i === currentSlide);
    });
}

// Нажатие на точки
dots.forEach((dot) => {

    dot.addEventListener("click", () => {
        showSlide(Number(dot.dataset.index));
    });

});

// Свайпы
let touchStartX = 0;
let touchEndX = 0;

slider.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

slider.addEventListener("touchend", (e) => {

    touchEndX = e.changedTouches[0].screenX;

    const difference = touchEndX - touchStartX;

    if (Math.abs(difference) < 50) return;

    if (difference < 0) {
        showSlide(currentSlide + 1);
    } else {
        showSlide(currentSlide - 1);
    }

}, { passive: true });

// Начальное состояние
showSlide(0);

/*ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss
const slider = document.getElementById("bottomSlider");

const slides = [
    document.getElementById("bottomBar"),
    document.getElementById("controlPanel"),
    document.getElementById("search-panel")
];

let currentSlide = 0;

function showSlide(index) {

    currentSlide = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {

        slide.classList.remove("active", "prev", "next");

        if (i === currentSlide) {
            slide.classList.add("active");
        } 
        else if (i < currentSlide) {
            slide.classList.add("prev");
        } 
        else {
            slide.classList.add("next");
        }

    });
}

let touchStartX = 0;
let touchEndX = 0;

slider.addEventListener("touchstart", (e) => {

    touchStartX = e.changedTouches[0].screenX;

}, { passive: true });

slider.addEventListener("touchend", (e) => {

    touchEndX = e.changedTouches[0].screenX;

    const difference = touchEndX - touchStartX;

    if (Math.abs(difference) < 50) return;

    if (difference < 0) {
        // Свайп влево
        showSlide(currentSlide + 1);
    } 
    else {
        // Свайп вправо
        showSlide(currentSlide - 1);
    }

}, { passive: true });
sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss*/

document.getElementById("jsonedit").addEventListener("click", function () {
    Android.openJsonEditor();
});

async function reloadPoints() {
    allPoints = await loadPointsAsync();
   window.points = allPoints;
    //clearMarkers();
    renderMarkers();
}

reloadPoints().then(() => {

    setTimeout(() => {
        const el = document.querySelector(".containerLoader");
        if (!el) return;
        el.classList.add("hide");
        setTimeout(() => el.remove(), 500);
    }, 3000);

});


//copy

console.log(activePoints);
document.addEventListener("click", async (e) => {
    if (!e.target.closest(".copyLine")) return;

    const coordinates = activePoints
        .map(p => `${p.name}: ${p.lat}, ${p.lon}`)
        .join("\n");

    await navigator.clipboard.writeText(coordinates);
    showAlert(`Скопировано точек: ${activePoints.length}`);
});

/*
document.querySelector(".modal-content").addEventListener("click", async (e) => {

    const rect = e.currentTarget.getBoundingClientRect();

    // Область кнопки ::after
    if (
        e.clientX < rect.right - 190 ||
        e.clientY > rect.top + 45
    ) return;

    const coordinates = activePoints.map(point =>
        `${point.name}: ${point.lat}, ${point.lon}`
    ).join("\n");

    try {
        await navigator.clipboard.writeText(coordinates);
        showAlert(`Скопировано точек: ${activePoints.length}`);
    } catch (error) {
        console.error("Ошибка копирования:", error);
        showAlert("Не удалось скопировать");
    }
});
console.log(activePoints);   */
/*
document.querySelector(".modal-contents").addEventListener("click", async (e) => {

    const rect = e.currentTarget.getBoundingClientRect();

    // Проверка попадания в кнопку
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (
        clickX < rect.width - 140 ||
        clickY < 10 ||
        clickY > 45
    ) return;

    const coordinates = activePoints
        .map(p => `${p.name}: ${p.lat}, ${p.lon}`)
        .join("\n");

    try {
        await navigator.clipboard.writeText(coordinates);
        showAlert(`Скопировано точек: ${activePoints.length}`);
    } catch (error) {
        console.error(error);
        showAlert("Ошибка копирования");
    }
});
console.log(activePoints); */
//copy




const themeOpen = document.getElementById("mapStyle");
const themeClose = document.getElementById("sergek-theme-close");
const themeSheet = document.getElementById("sergek-theme-sheet");
const themeOverlay = document.getElementById("sergek-theme-overlay");

const THEME_STORAGE_KEY = "sergekMapTheme";

const themePaths = {
    default: "mapstyle/map26.json",
    orange: "",
    blue: "",
    green: "",
    white: "",
    dark: "",
    light: "",
    gray: "",
    night: "",
    pastel: "",
    retro: "",
    terrain: "",
    satellite: "",
    minimal: "",
    contrast: ""
};

// Получение сохранённой темы
function getSavedTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);

        if (saved && themePaths[saved]) {
            return saved;
        }
    } catch (error) {
        console.warn("Не удалось прочитать тему:", error);
    }

    return "default";
}

// Применение темы
function applyMapTheme(theme, save = true) {
    const path = themePaths[theme];

    if (!path || !map) return;

    map.setStyle(path);

    if (save) {
        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch (error) {
            console.warn("Не удалось сохранить тему:", error);
        }
    }
}

// Восстановление темы при запуске
const savedTheme = getSavedTheme();

const savedRadio = document.querySelector(
    `input[name="sergek-theme"][value="${savedTheme}"]`
);

if (savedRadio) {
    savedRadio.checked = true;
}

// Применяем сохранённый стиль после создания карты
if (map.isStyleLoaded()) {
    applyMapTheme(savedTheme, false);
} else {
    map.once("load", () => {
        applyMapTheme(savedTheme, false);
    });
}

// Открытие панели
themeOpen?.addEventListener("click", () => {
    themeSheet?.classList.add("active");
    themeOverlay?.classList.add("active");
});

// Закрытие панели
function closeThemeSheet() {
    themeSheet?.classList.remove("active");
    themeOverlay?.classList.remove("active");
}

themeClose?.addEventListener("click", closeThemeSheet);
themeOverlay?.addEventListener("click", closeThemeSheet);

// Переключение стилей
document.querySelectorAll('input[name="sergek-theme"]').forEach(input => {
    input.addEventListener("change", () => {
        applyMapTheme(input.value);
    });
});



/*
function createPointMarker(point, map) {

    const isBuilding = /\bbuilding\b/i.test(
        point.description || ""
    );

    // Обычный маркер
    if (!isBuilding) {
        return new maplibregl.Marker()
            .setLngLat([point.lon, point.lat])
            .addTo(map);
    }

    // Создаём элемент
    const element = document.createElement("div");

    element.style.cssText = `
        all: initial;
        display: block;
        width: 58px;
        height: 58px;
        background: transparent;
        border: none;
        padding: 0;
        margin: 0;
        box-shadow: none;
        cursor: pointer;
        overflow: visible;
        zIndex: 4000;
    `;

    const svgNS = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("width", "58");
    svg.setAttribute("height", "58");

    svg.style.cssText = `
        display: block;
        overflow: visible;
    `;

    svg.innerHTML = `
        <defs>

            <linearGradient id="crystal-${point.name}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#e8ffff"/>
                <stop offset="35%" stop-color="#64dcff"/>
                <stop offset="70%" stop-color="#4778ed"/>
                <stop offset="100%" stop-color="#b58aff"/>
            </linearGradient>

            <filter id="glow-${point.name}" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5"/>
            </filter>

        </defs>

        <!-- Свечение -->
        <polygon
            points="50,3 88,25 97,65 50,97 3,65 12,25"
            fill="#55caff"
            opacity="0.8"
            filter="url(#glow-${point.name})"
        />

        <!-- Основной кристалл -->
        <polygon
            points="50,3 88,25 97,65 50,97 3,65 12,25"
            fill="url(#crystal-${point.name})"
            stroke="#e4faff"
            stroke-width="2"
        />

        <!-- Грани -->
        <path
            d="
                M12 25 L50 48 L88 25
                M3 65 L50 48 L97 65
                M50 48 L50 97
            "
            fill="none"
            stroke="#ffffff"
            stroke-width="1.5"
            opacity="0.7"
        />

        <!-- Блики -->
        <path
            d="M12 25 L50 3 L50 48 Z"
            fill="#ffffff"
            opacity="0.3"
        />

        <path
            d="M88 25 L50 3 L50 48 Z"
            fill="#ffffff"
            opacity="0.15"
        />

        <!-- Текст -->
        <text
            x="50"
            y="55"
            text-anchor="middle"
            dominant-baseline="middle"
            font-size="17"
            font-weight="bold"
            font-family="Arial, sans-serif"
            fill="#ffffff"
            stroke="#315a9b"
            stroke-width="0.5"
            paint-order="stroke"
        >${point.name}</text>
    `;

    element.appendChild(svg);

    // MapLibre marker
    const marker = new maplibregl.Marker({
        element: element,
        anchor: "center"
    })
    .setLngLat([point.lon, point.lat])
    .addTo(map);

    return marker;
}
activePoints.forEach(point => {
    createPointMarker(point, map);
});
*/

