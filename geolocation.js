
const SMOOTH = 0.08;
const MIN_MOVE = 2;

const FOV_DEG = 80;
const DIST_METERS = 150;

const RADAR_SOURCE = "userRadar";
const RADAR_CIRCLE = "userRadarCircle";
const RADAR_SECTOR = "userRadarSector";

let following = false;

let userCoords = null;
let targetCoords = null;
let renderCoords = null;

let userHeading = 0;
let headingAvailable = false;

let watchId = null;
let animationRunning = false;
let orientationStarted = false;
let radarReady = false;

const followBtn = document.getElementById("setLocationBtn");
const refreshBtn = document.getElementById("refreshLocationBtn");



// ПРОВЕРКА КООРДИНАТ
function validCoords(coords) {
    return (
        Array.isArray(coords) &&
        coords.length >= 2 &&
        Number.isFinite(coords[0]) &&
        Number.isFinite(coords[1]) &&
        Math.abs(coords[0]) <= 180 &&
        Math.abs(coords[1]) <= 90
    );
}
// ПРОВЕРКА КООРДИНАТ//

// РАССТОЯНИЕ
function distanceMeters(a, b) {

    if (!validCoords(a) || !validCoords(b)) {
        return Infinity;
    }

    const R = 6371000;

    const dLat = (b[1] - a[1]) * Math.PI / 180;
    const dLon = (b[0] - a[0]) * Math.PI / 180;

    const lat1 = a[1] * Math.PI / 180;
    const lat2 = b[1] * Math.PI / 180;

    const x = dLon * Math.cos((lat1 + lat2) / 2);
    const y = dLat;

    return Math.sqrt(x * x + y * y) * R;
}
// РАССТОЯНИЕ//


// ПОСТРОЕНИЕ КРУГА
function buildCircle(center, radius, steps = 64) {

    if (!validCoords(center)) return null;

    const [lon, lat] = center;
    const R = 6378137;

    const coords = [];

    for (let i = 0; i <= steps; i++) {

        const angle = i / steps * Math.PI * 2;

        const dx = radius * Math.cos(angle);
        const dy = radius * Math.sin(angle);

        const dLat = dy / R;
        const cosLat = Math.max(
            0.000001,
            Math.abs(Math.cos(lat * Math.PI / 180))
        );

        const dLon = dx / (R * cosLat);

        coords.push([
            lon + dLon * 180 / Math.PI,
            lat + dLat * 180 / Math.PI
        ]);
    }

    return {
        type: "Polygon",
        coordinates: [coords]
    };
}
// ПОСТРОЕНИЕ КРУГА//


// ПОСТРОЕНИЕ СЕКТОРА
function buildConePolygon(center, bearing, fov, radius) {

    if (!validCoords(center)) return null;
    if (!Number.isFinite(bearing)) return null;

    const [lon, lat] = center;

    const R = 6378137;
    const steps = 40;

    const coords = [[...center]];

    const bearingRad = bearing * Math.PI / 180;
    const halfFov = fov / 2 * Math.PI / 180;

    const cosLat = Math.max(
        0.000001,
        Math.abs(Math.cos(lat * Math.PI / 180))
    );

    for (let i = 0; i <= steps; i++) {

        const angle =
            bearingRad - halfFov +
            (i / steps) * halfFov * 2;

        const dx = radius * Math.sin(angle);
        const dy = radius * Math.cos(angle);

        const dLat = dy / R;
        const dLon = dx / (R * cosLat);

        coords.push([
            lon + dLon * 180 / Math.PI,
            lat + dLat * 180 / Math.PI
        ]);
    }

    coords.push([...center]);

    return {
        type: "Polygon",
        coordinates: [coords]
    };
}
// ПОСТРОЕНИЕ СЕКТОРА//


// ПУСТОЙ GEOJSON
function emptyRadarData() {

    return {
        type: "FeatureCollection",
        features: []
    };
}
// ПУСТОЙ GEOJSON//


// ИНИЦИАЛИЗАЦИЯ РАДАРА
function initRadarLayer() {

    if (!map || !map.isStyleLoaded()) {
        console.log("RADAR: стиль ещё не готов");
        return false;
    }

    console.log("RADAR: проверка слоёв");


    // SOURCE
    if (!map.getSource(RADAR_SOURCE)) {

        map.addSource(RADAR_SOURCE, {
            type: "geojson",
            data: emptyRadarData()
        });

        console.log("RADAR: SOURCE CREATED");
    }


    // CIRCLE
    if (!map.getLayer(RADAR_CIRCLE)) {

        map.addLayer({
            id: RADAR_CIRCLE,
            type: "fill",
            source: RADAR_SOURCE,

            filter: [
                "==",
                ["get", "shape"],
                "circle"
            ],

            paint: {
                "fill-color": "#36A2FF",
                "fill-opacity": 0.12,
                "fill-outline-color": "#36A2FF"
            }
        });

        console.log("RADAR: CIRCLE CREATED");
    }
    // SECTOR


    if (!map.getLayer(RADAR_SECTOR)) {

        map.addLayer({
            id: RADAR_SECTOR,
            type: "fill",
            source: RADAR_SOURCE,

            filter: [
                "==",
                ["get", "shape"],
                "sector"
            ],

            paint: {
                "fill-color": "#36A2FF",
                "fill-opacity": 0.28,
                "fill-outline-color": "#36A2FF"
            }
        });

        console.log("RADAR: SECTOR CREATED");
    }

    radarReady =
        !!map.getSource(RADAR_SOURCE) &&
        !!map.getLayer(RADAR_CIRCLE) &&
 !!map.getLayer(RADAR_SECTOR);

    console.log("RADAR READY:", radarReady);

    if (radarReady) {
        updateRadar();
    }

    return radarReady;
}
// ИНИЦИАЛИЗАЦИЯ РАДАРА//


// ОБНОВЛЕНИЕ РАДАРА
function updateRadar() {

    if (!map || !map.isStyleLoaded()) return;

    const source = map.getSource(RADAR_SOURCE);

    if (!source) return;

if (
    !following ||
    !validCoords(userCoords) ||
    !validCoords(renderCoords)
) {
    source.setData(emptyRadarData());
    return;
}
    const center = renderCoords;

    const circle = buildCircle(
        center,
        DIST_METERS
    );

    const sector = buildConePolygon(
        center,
        userHeading,
        FOV_DEG,
        DIST_METERS
    );

    if (!circle || !sector) {
        source.setData(emptyRadarData());
        return;
    }

    source.setData({

        type: "FeatureCollection",

        features: [

            {
                type: "Feature",

                properties: {
                    shape: "circle"
                },

                geometry: circle
            },

            {
                type: "Feature",

                properties: {
                    shape: "sector"
                },

                geometry: sector
            }

        ]

    });
}
// ОБНОВЛЕНИЕ РАДАРА//



// ПЛАВНОЕ ДВИЖЕНИЕ МАРКЕРА
function startMarkerAnimation() {

    if (animationRunning) return;

    animationRunning = true;

    function loop() {

        if (
            userMarker &&
            validCoords(renderCoords) &&
            validCoords(targetCoords)
        ) {

            const dx = targetCoords[0] - renderCoords[0];
            const dy = targetCoords[1] - renderCoords[1];

            renderCoords[0] += dx * SMOOTH;
            renderCoords[1] += dy * SMOOTH;

            userMarker.setLngLat(renderCoords);

            if (following) {
                updateRadar();
            }
        }

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
}
// ПЛАВНОЕ ДВИЖЕНИЕ МАРКЕРА//



//radar
function getDistance(start, end) {

    const R = 6371000;

    const toRad = deg => deg * Math.PI / 180;

    const lat1 = toRad(start[1]);
    const lat2 = toRad(end[1]);

    const dLat = lat2 - lat1;
    const dLon = toRad(end[0] - start[0]);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1) * Math.cos(lat2) *
        Math.sin(dLon / 2) ** 2;

    return R * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );
}


//radar



// GPS
function startWatchingPosition() {

    if (!navigator.geolocation) {
        console.error("GPS НЕ ПОДДЕРЖИВАЕТСЯ");
        return;
    }

    if (watchId !== null) return;

    watchId = navigator.geolocation.watchPosition(

        (pos) => {

            const lon = pos.coords.longitude;
            const lat = pos.coords.latitude;

            const coords = [lon, lat];

// СКОРОСТЬ
const speed = pos.coords.speed;

updateSpeedometer(speed);

// GPS ДИАГНОСТИКА
//console.clear();

console.log("=== GPS ДИАГНОСТИКА ===");

console.log("Широта:", lat);
console.log("Долгота:", lon);

console.log("Точность GPS:", pos.coords.accuracy, "м");

console.log(
    "Скорость:",
    speed !== null
        ? (speed * 3.6).toFixed(2) + " км/ч"
        : "Нет данных"
);

console.log(
    "Время:",
    new Date(pos.timestamp).toLocaleTimeString()
);

// СКОРОСТЬ//

            
            if (!validCoords(coords)) {
                console.warn("GPS: некорректные координаты");
                return;
            }

            userCoords = coords;

            window.userCoords = coords;

           
            // Первоначальная позиция
            if (!renderCoords) {
                renderCoords = [...coords];
            }

            if (!targetCoords) {
                targetCoords = [...coords];
            }

           
            // Создание маркера
            /*
            if (!userMarker) {

    const el = document.createElement("div");

    el.className = "user-marker";

    userMarker = new maplibregl.Marker({
        element: el,
        anchor: "center"
    })
    .setLngLat(coords)
    .addTo(map);

} else {

    userMarker.setLngLat(coords);

}*/
            // Создание маркера и Popup
/*
if (!userMarker) {

    const el = document.createElement("div");
    el.className = "user-marker";

    const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: true,
        closeOnMove: false,
        anchor: "bottom",
        offset: 25,
        className: "sergek-user-popup",
        focusAfterOpen: false,
        maxWidth: "none"
    });

    popup.setHTML(`
        <div class="gps-popup">

            <div class="gps-popup-title">
                 GPS
            </div>

            <div class="gps-buttons">
                <button class="gps-btn gps-btn-coordinates"></button>
                <button class="gps-btn gps-btn-accuracy"></button>
                <button class="gps-btn gps-btn-altitude"></button>
                <button class="gps-btn gps-btn-speed"></button>
                <button class="gps-btn gps-btn-heading"></button>
                <button class="gps-btn gps-btn-new"></button>
            </div>

        </div>
    `);

    userMarker = new maplibregl.Marker({
        element: el,
        anchor: "center"
    })
    .setLngLat(coords)
    .setPopup(popup)
    .addTo(map);

  //  popup.addTo(map);

const speedBtn = popup.getElement()
    .querySelector(".gps-btn-speed");

speedBtn.onclick = () => {

    const speedometer = document.getElementById("speedometer");

    if (!speedometer) {
        console.error("Speedometer не найден!");
        return;
    }

    speedometer.classList.toggle("active");

    console.log("Speedometer:", speedometer.classList.contains("active"));
};

} else {

    userMarker.setLngLat(coords);

}*/
            if (!userMarker) {

    const el = document.createElement("div");
    el.className = "user-marker";

// radar
                
el.innerHTML = `
    <div class="direction-ring">
        <div class="direction-ball"></div>
    </div>
`;

previousHeadingCoords = coords;
// radar 
                
    const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: true,
        closeOnMove: false,
        anchor: "bottom",
        offset: 25,
        className: "sergek-user-popup",
        focusAfterOpen: false,
        maxWidth: "none"
    });

    popup.setHTML(`
        <div class="gps-popup">

            <div class="gps-popup-title">
                GPS
            </div>

            <div class="gps-buttons">
                <button class="gps-btn gps-btn-coordinates">LOC</button>
                <button class="gps-btn gps-btn-accuracy">GPS-навигация и контроль скорости</button>
                <button class="gps-btn gps-btn-altitude">STREET</button>
                <button class="gps-btn gps-btn-speed">S/P</button>
                <button class="gps-btn gps-btn-heading">PING</button>
                <button class="gps-btn gps-btn-new">RADAR</button>
            </div>

        </div>
    `);

    userMarker = new maplibregl.Marker({
        element: el,
        anchor: "center"
    })
    .setLngLat(coords)
    .setPopup(popup)
    .addTo(map);

    // Обработчик открытия Popup
    popup.on("open", () => {

        const speedBtn = popup.getElement()
            .querySelector(".gps-btn-speed");

        speedBtn.onclick = () => {

            const speedometer = document.getElementById("speedometer");

            if (!speedometer) {
                console.error("Speedometer не найден!");
                return;
            }

            speedometer.classList.toggle("active");

        };

    });
                //radar
                /*
const gpsBtn = popup.getElement()
    .querySelector(".gps-btn");

gpsBtn.onclick = () => {
    const marker = userMarker.getElement();

    marker.classList.toggle("direction-off");
};*/
                popup.on("open", () => {

    const gpsBtn = popup.getElement()
        .querySelector(".gps-btn");

    gpsBtn.onclick = () => {

        const marker = userMarker.getElement();

        marker.classList.toggle("direction-off");

    };

});

                //radar

} else {

    userMarker.setLngLat(coords);

    //radar

if (previousHeadingCoords) {

const distance = getDistance(
    previousHeadingCoords,
    coords
);

    // Игнорируем GPS-дрожание
    if (distance > 3) {

        const bearing = calculateBearing(
            previousHeadingCoords,
            coords
        );
        
        const ring = userMarker.getElement()
    .querySelector(".direction-ring");

if (ring) {
    ring.style.setProperty("--heading", `${bearing}deg`);
}

        userMarker.getElement().style.setProperty(
            "--heading",
            `${bearing}deg`
        );

        previousHeadingCoords = coords;
    }
}
  //radar

}
            // Обновление целевой позиции
            if (
                distanceMeters(targetCoords, coords) >= MIN_MOVE
            ) {

                targetCoords = [...coords];
            }

           
            // Запуск анимации
            if (!animationRunning) {
                startMarkerAnimation();
            }

            if (following) {
                updateRadar();
            }

            console.log("GPS:", coords);
            
        },

        (err) => {

            console.error(
                "GPS ERROR:",
                err.code,
                err.message
            );
        },

        {
            enableHighAccuracy: true,
            maximumAge: 1000,
            timeout: 20000
        }
    );
}
// GPS//

//radar
let previousHeadingCoords = null;

function calculateBearing(start, end) {

    const toRad = deg => deg * Math.PI / 180;

    const lat1 = toRad(start[1]);
    const lat2 = toRad(end[1]);

    const dLon = toRad(end[0] - start[0]);

    const y = Math.sin(dLon) * Math.cos(lat2);

    const x =
        Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) *
        Math.cos(dLon);

    return (
        Math.atan2(y, x) * 180 / Math.PI + 360
    ) % 360;
}
//radar


// СООБЩЕНИЕ ВКЛЮЧИТЕ GPS
let gpsCheckTimer = null;
let gpsCheckInProgress = false;
let lastGpsError = null;

function showGpsMessage(loc) {
  showAlert(loc);
}

function checkGpsStatus() {

    navigator.geolocation.getCurrentPosition(

        () => {
            // GPS работает — ничего не показываем
        },

        (error) => {

            if (error.code === 1) {
                showAlert("Разрешите доступ к геолокации");
            }

            if (error.code === 2) {
                showAlert("Включите геолокацию на устройстве");
            }

            if (error.code === 3) {
                console.log("GPS: timeout");
            }

        },

        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 8000
        }
    );
}

function startGpsStatusCheck() {

    if (gpsCheckTimer !== null) return;

    checkGpsStatus();

    gpsCheckTimer = setInterval(() => {
        checkGpsStatus();
    }, 15000);
}
// СООБЩЕНИЕ ВКЛЮЧИТЕ GPS//




// КОМПАС
async function initOrientation() {

    if (orientationStarted) return;

    if (typeof DeviceOrientationEvent === "undefined") {
        console.warn("COMPASS: недоступен");
        return;
    }

    try {

        if (
            typeof DeviceOrientationEvent.requestPermission ===
            "function"
        ) {

            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== "granted") {
                console.warn("COMPASS: доступ запрещён");
                return;
            }
        }

        function handleOrientation(e) {

            let heading = null;

            if (
                Number.isFinite(e.webkitCompassHeading)
            ) {

                heading = e.webkitCompassHeading;

            } else if (
                e.absolute === true &&
                Number.isFinite(e.alpha)
            ) {

                heading = 360 - e.alpha;
            }

            if (!Number.isFinite(heading)) return;

            userHeading = (heading + 360) % 360;

            headingAvailable = true;

            if (following) {
                updateRadar();
            }
        }

        window.addEventListener(
            "deviceorientation",
            handleOrientation,
            true
        );

        window.addEventListener(
            "deviceorientationabsolute",
            handleOrientation,
            true
        );

        orientationStarted = true;

        console.log("COMPASS INITIALIZED");

    } catch (error) {

        console.error("COMPASS ERROR:", error);
    }
}
// КОМПАС//



// КНОПКА СЛЕЖЕНИЯ
if (followBtn) {

    followBtn.onclick = async () => {

        following = !following;

        followBtn.style.backgroundColor =
            following ? "#41644A" : "transparent";

        followBtn.style.color = "#fff";

        if (following) {

            // Включаем компас
            initOrientation();

            // Запускаем GPS
            startWatchingPosition();

            // Центрируем карту
            if (validCoords(userCoords)) {

                map.easeTo({
                    center: userCoords,
                    bearing: userHeading,
                    duration: 500,
                    essential: true
                });
            }

            // Показываем радар
            updateRadar();

        } else {

            // Полностью очищаем радар
            const source = map.getSource(RADAR_SOURCE);

            if (source) {
                source.setData(emptyRadarData());
            }

            console.log("RADAR DISABLED");
        }

        console.log("FOLLOWING:", following);
    };
}
// КНОПКА СЛЕЖЕНИЯ//


// КНОПКА ОБНОВЛЕНИЯ ПОЗИЦИИ
if (refreshBtn) {

    refreshBtn.onclick = () => {

        if (!validCoords(userCoords)) return;

        map.flyTo({

            center: userCoords,
            zoom: 14,
            essential: true

        });
    };
}
// КНОПКА ОБНОВЛЕНИЯ ПОЗИЦИИ//





/*
// При первой загрузке и каждой смене стиля
map.on("style.load", () => {

    console.log("MAP STYLE LOADED");

    radarReady = false;

    initRadarLayer();

});
// При первой загрузке и каждой смене стиля//
*/


// GPS запускаем один раз после загрузки карты
let radarInitScheduled = false;

function scheduleRadarInit() {

    if (radarInitScheduled) return;

    radarInitScheduled = true;

    function checkStyle() {

        if (!map.isStyleLoaded()) {
            requestAnimationFrame(checkStyle);
            return;
        }

        radarInitScheduled = false;

        console.log("RADAR: стиль готов");

        initRadarLayer();
    }

    requestAnimationFrame(checkStyle);
}
// GPS запускаем один раз после загрузки карты//



// Скорость передвижения 
/*
window.gpsWatchId = navigator.geolocation.watchPosition(
(position) => {
const speed = position.coords.speed;


updateSpeedometer(speed);
       console.clear();

    console.log("=== GPS ДИАГНОСТИКА ===");

    console.log("Широта:", position.coords.latitude);
    console.log("Долгота:", position.coords.longitude);

    console.log(
        "Точность GPS:",
        position.coords.accuracy,
        "м"
    );

    console.log(
        "Скорость:",
        speed !== null
            ? (speed * 3.6).toFixed(2) + " км/ч"
            : "Нет данных"
    );

    console.log(
        "Время:",
        new Date(position.timestamp).toLocaleTimeString()
    );
},
(error) => {
    console.error("GPS ERROR:", error.code, error.message);
},
{
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10000
}
   );
*/

const speedElement = document.getElementById("speedValue");
const speedometer = document.getElementById("speedometer");

function updateSpeedometer(speed) {

    const kmh = speed !== null && Number.isFinite(speed)
        ? Math.max(0, speed * 3.6)
        : 0;

    const displaySpeed = Math.round(kmh);

    speedElement.textContent = displaySpeed;

    const maxSpeed = 180;
    const progress = Math.min(kmh / maxSpeed, 1);

    const angle = progress * 270;

    speedometer.style.background = `
        conic-gradient(
            from 225deg,
            #FF0000 0deg,
            #000000 ${angle}deg,
            rgba(255,255,255,0.10) ${angle}deg 270deg,
            transparent 270deg
        )
    `;
}
// Скорость передвижения//


// Смена или загрузка стиля
map.on("style.load", () => {

    console.log("MAP STYLE LOADED");

    radarReady = false;

    scheduleRadarInit();
    startWatchingPosition();
    startGpsStatusCheck();
//    initRadarLayer();
});

map.on("rotate", () => {
    if (!userMarker) return;

    userMarker.getElement().style.setProperty(
        "--map-bearing",
        `${map.getBearing()}deg`
    );
});


// Первоначальная загрузка карты
map.on("load", () => {

   // console.log("MAP LOADED");



   // scheduleRadarInit();

});
// Первоначальная загрузка карты//


// Если скрипт подключился после загрузки
if (map.loaded()) {
 //   startWatchingPosition();
}

if (map.isStyleLoaded()) {
 //   scheduleRadarInit();
}

map.on("load", () => {

 //   console.log("MAP LOADED");

//   startGpsStatusCheck();
});


// =========================================
// DEBUG PANEL
// =========================================
/*
const debugPanel = document.createElement("div");

debugPanel.id = "radarDebugPanel";

Object.assign(debugPanel.style, {

    position: "fixed",
    top: "10px",
    left: "10px",
    zIndex: "999999",
    width: "190px",
    padding: "10px",
    background: "rgba(0,0,0,0.85)",
    color: "#00ff88",
    font: "12px monospace",
    borderRadius: "8px",
    pointerEvents: "none",
    whiteSpace: "pre-line",
    lineHeight: "1.5",
    boxSizing: "border-box"

});

document.body.appendChild(debugPanel);


function updateRadarDebug() {

    const styleLoaded = map.isStyleLoaded();

    const values = {

        marker: !!userMarker,
        GPS: validCoords(userCoords),
        render: validCoords(renderCoords),

        source: !!map.getSource(RADAR_SOURCE),
        circle: !!map.getLayer(RADAR_CIRCLE),
        sector: !!map.getLayer(RADAR_SECTOR),

        radar: radarReady,
        compass: headingAvailable,
        heading: Math.round(userHeading),

        follow: following,
        style: styleLoaded

    };

    debugPanel.textContent = Object.entries(values)

        .map(([key, value]) => `${key}: ${value}`)

        .join("\n");
} */

//setInterval(updateRadarDebug, 1000);

//updateRadarDebug();
