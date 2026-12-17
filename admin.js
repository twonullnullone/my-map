const supabaseClien = spb;

const menuPanel = document.getElementById("admin-panel-background");
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");

const menuName = document.getElementById("menuName");
const menuRoleEmail = document.getElementById("menuRoleEmail");

const adminButtons = document.getElementById("adminButtons");
const userButtons = document.getElementById("userButtons");

let currentProfile = null;


// ======================================
// GPS: СОХРАНЕНИЕ КООРДИНАТ В SUPABASE
// ======================================

let gpsWatchId = null;
let lastGpsSave = 0;

async function saveMyGPS(latitude, longitude) {
    if (!currentProfile?.id) {
        console.warn("GPS: профиль ещё не загружен");
        return;
    }

    try {
        const { data, error } = await supabaseClien
            .from("profiles")
            .update({
                gps_lat: latitude,
                gps_lon: longitude,
                last_seen_at: new Date().toISOString()
            })
            .eq("id", currentProfile.id)
            .select("id, gps_lat, gps_lon");

        if (error) throw error;

        if (!data?.length) {
            console.error("GPS: запись не обновлена. Проверь RLS.");
            return;
        }

        console.log("GPS СОХРАНЁН:", data[0]);

    } catch (error) {
        console.error("GPS SAVE ERROR:", error);
    }
}

// ======================================
// GPS: ПОСТОЯННОЕ ОТСЛЕЖИВАНИЕ
// ======================================

function startUserGPS() {

    if (!currentProfile?.id) {
        console.warn("GPS: пользователь не авторизован");
        return;
    }

    if (!navigator.geolocation) {
        console.error("GPS не поддерживается устройством");
        return;
    }

    if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
    }

    gpsWatchId = navigator.geolocation.watchPosition(
        async (position) => {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            console.log("GPS ПОЛУЧЕН:", latitude, longitude);

            const now = Date.now();

            // Сохраняем координаты не чаще одного раза в 5 секунд
            if (now - lastGpsSave < 5000) return;

            lastGpsSave = now;

            await saveMyGPS(latitude, longitude);
        },

        (error) => {
             console.error("GPS ERROR:", {
        code: error.code,
        message: error.message,
        PERMISSION_DENIED: error.PERMISSION_DENIED,
        POSITION_UNAVAILABLE: error.POSITION_UNAVAILABLE,
        TIMEOUT: error.TIMEOUT
    });
        },

        {
            enableHighAccuracy: true,
            maximumAge: 0,
            timeout: 20000
        }
    );
}


function showBlockedScreen() {
    document.getElementById("blocked-screen")?.classList.add("active");

    document.body.style.overflow = "hidden";
}

// ======================================
// ОБНОВЛЕНИЕ GPS-КООРДИНАТ В SUPABASE
// ======================================


let gpsSaveInterval = null;
let lastSavedGPS = null;

async function updateMyGPS() {
    if (!currentProfile?.id) return;

    if (!navigator.geolocation) {
        menuAlert("Геолокация не поддерживается.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                const { error } = await supabaseClien
                    .from("profiles")
                    .update({
                        gps_lat: lat,
                        gps_lon: lon
                    })
                    .eq("id", currentProfile.id);

                if (error) throw error;

                lastSavedGPS = { lat, lon };

                console.log("GPS SAVED:", lat, lon);

            } catch (error) {
                console.error("GPS DATABASE ERROR:", error);
            }
        },

        (error) => {
            console.warn(
                "GPS ERROR:",
                error.code,
                error.message
            );
        },

        {
            enableHighAccuracy: false,
            timeout: 60000,
            maximumAge: 15000
        }
    );
}


// ==============================
// ОТКРЫТИЕ МЕНЮ
// ==============================

function formatLastSeen(lastSeenAt) {
    if (!lastSeenAt) return "Нет данных";

    const date = new Date(lastSeenAt);

    if (isNaN(date.getTime())) return "Неизвестно";

    return new Intl.DateTimeFormat("ru-RU", {
        timeZone: "Asia/Almaty",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).format(date);
}

async function openComapMenu() {
    try {
        const { data: authData, error: authError } =
            await supabaseClien.auth.getUser();

        if (authError || !authData.user) {
            console.warn("Пользователь не авторизован");
            return;
        }

        const { data: profile, error } = await supabaseClien
            .from("profiles")
            .select("id, username, email, role, is_blocked")
            .eq("id", authData.user.id)
            .single();

        if (error) throw error;

        if (!profile) {
            throw new Error("Профиль не найден");
        }

        // Проверка блокировки
        if (profile.is_blocked) {
            showBlockedScreen();
            return;
        }

        currentProfile = profile;

        const isAdmin = profile.role === "admin";

        // Информация профиля
        menuName.textContent = profile.username || "Пользователь";

        menuRoleEmail.textContent = `${isAdmin ? "ADMIN" : "USER"}: ${profile.email || authData.user.email}`;

        // Разделы меню
        adminButtons.hidden = !isAdmin;
        userButtons.hidden = isAdmin;

        // Открытие панели
        menuPanel.classList.add("active");

        // Загрузка пользователей только для администратора
        if (isAdmin) {
            await loadAdminUsers();
        }
    } catch (error) {
        console.error("MENU ERROR:", error);
        alert("Не удалось открыть меню.");
    }
}

// ==============================
// ЗАКРЫТИЕ МЕНЮ
// ==============================


const menuCheckbox = menuToggle?.querySelector("input");

let menuOpening = false;

async function handleMenuToggle() {

    if (menuOpening) return;

    // Защита от повторных нажатий
    menuOpening = true;
    menuToggle.style.pointerEvents = "none";

    try {

        if (menuPanel.classList.contains("active")) {
            closeComapMenu();
            return;
        }

        await openComapMenu();

    } finally {

        menuOpening = false;
        menuToggle.style.pointerEvents = "";

        // Синхронизация анимации с панелью
        menuCheckbox.checked =
            menuPanel.classList.contains("active");
    }
}

menuCheckbox?.addEventListener("change", handleMenuToggle);

function closeComapMenu() {

    menuPanel?.classList.remove("active");

    if (menuCheckbox) {
        menuCheckbox.checked = false;
    }
}

menuClose?.addEventListener("click", closeComapMenu);


// Кнопка закрытия
menuClose?.addEventListener("click", closeComapMenu);


// ==============================
// ПРОВЕРКА АДМИНИСТРАТОРА
// ==============================

function requireAdmin() {
    if (!currentProfile || currentProfile.role !== "admin") {
        console.warn("Недостаточно прав");
        return false;
    }

    return true;
}

// ==============================
// СПИСОК ПОЛЬЗОВАТЕЛЕЙ
// ==============================

async function loadAdminUsers() {
    if (!requireAdmin()) return;

    const container = document.getElementById("admin-users");

    if (!container) return;

    container.innerHTML = "<p>Загрузка пользователей...</p>";

    try {
        const { data: users, error } = await supabaseClien
            .from("profiles")
            .select("id, username, email, role, is_blocked")
            .order("username", { ascending: true });

        if (error) throw error;

        container.innerHTML = "";

        if (!users || users.length === 0) {
            container.innerHTML = "<p>Пользователи не найдены.</p>";
            return;
        }

        users.forEach((user) => {
            const card = document.createElement("div");
            card.className = "admin-user-card";

            const info = document.createElement("div");
            info.className = "admin-user-info";

            const name = document.createElement("strong");
            name.textContent = user.username || "Без имени";

            const email = document.createElement("p");
            email.textContent = user.email || "Нет email";

            const role = document.createElement("small");
            role.textContent = user.role || "user";

            const status = document.createElement("small");
            status.textContent = user.is_blocked ? "Заблокирован" : "Активен";

            info.append(name, email, role, status);

            const actions = document.createElement("div");
            actions.className = "admin-user-actions";

            if (user.id !== currentProfile.id) {
                const blockButton = document.createElement("button");

                blockButton.textContent = user.is_blocked
                    ? "Разблокировать"
                    : "Заблокировать";

                blockButton.addEventListener("click", () => {
                    toggleUserBlock(user.id, !user.is_blocked);
                });

                actions.appendChild(blockButton);
            }

            card.append(info, actions);
            container.appendChild(card);
        });
    } catch (error) {
        console.error("LOAD USERS ERROR:", error);
        container.innerHTML = "<p>Ошибка загрузки пользователей.</p>";
    }
}

//one

// ======================================
// УВЕДОМЛЕНИЯ
// Все информационные сообщения через showAlert
// ======================================

function menuAlert(text) {
    if (typeof showAlert === "function") {
        showAlert(text);
    } else {
        console.error("showAlert() не найдена:", text);
    }
}

// ======================================
// ONLINE / OFFLINE
// Online — активность за последние 5 минут
// ======================================
/*
function getUserStatus(lastSeen) {
    if (!lastSeen) return "offline";

    const lastTime = new Date(lastSeen).getTime();

    if (!Number.isFinite(lastTime)) return "offline";

    return Date.now() - lastTime <= 5 * 60 * 1000
        ? "online"
        : "offline";
}*/
/*
function getUserStatus(lastSeenAt) {
    if (!lastSeenAt) return "offline";

    const lastSeen = new Date(lastSeenAt).getTime();

    if (!Number.isFinite(lastSeen)) return "offline";

    const difference = Date.now() - lastSeen;

    return difference <= 90000 && difference >= 0
        ? "online"
        : "offline";
}
*/
/*
function getUserStatus(lastSeenAt) {
    if (!lastSeenAt) return "offline";

    const lastSeen = new Date(lastSeenAt).getTime();
    const diff = Date.now() - lastSeen;

    return diff >= 0 && diff <= 90000
        ? "online"
        : "offline";
}*/
/*
function getUserStatus(lastSeenAt) {
    if (!lastSeenAt) return "offline";

    const lastSeen = new Date(lastSeenAt).getTime();

    if (!Number.isFinite(lastSeen)) return "offline";

    const diff = Date.now() - lastSeen;

    return diff >= 0 && diff <= 30000
        ? "online"
        : "offline";
}*/
function getUserStatus(lastSeenAt) {
    if (!lastSeenAt) return "offline";

    const timestamp = new Date(lastSeenAt).getTime();

    if (!Number.isFinite(timestamp)) return "offline";

    return Date.now() - timestamp <= 30000 && Date.now() >= timestamp
        ? "online"
        : "offline";
}

// ======================================
// ЗАГРУЗКА ПОЛЬЗОВАТЕЛЕЙ
// ======================================

async function loadAdminUsers() {
    if (!requireAdmin()) return;

    const container = document.getElementById("admin-users");
    if (!container) return;

    container.innerHTML = "<p>Загрузка...</p>";

    try {
        const { data: users, error } = await supabaseClient
            .from("profiles")
            .select(
                `
                id,
                username,
                email,
                role,
                is_blocked,
                gps_lat,
                gps_lon,
                last_seen_at
            `,
            )
            .order("username");

        if (error) throw error;

        container.innerHTML = "";

        if (!users?.length) {
            container.textContent = "Пользователи не найдены.";
            return;
        }

        users.forEach((user) => {
            const status = getUserStatus(user.last_seen_at);

            const card = document.createElement("div");
            card.className = "admin-user-card";

            const info = document.createElement("div");
            info.className = "admin-user-info";

            const name = document.createElement("strong");
            name.textContent = user.username || "Без имени";

            const email = document.createElement("p");
            email.textContent = user.email || "Нет email";

            const role = document.createElement("small");
            role.textContent = user.role || "user";

            const online = document.createElement("span");

            online.className = `user-status ${status}`;
            online.dataset.statusUser = user.id;

            online.textContent = status === "online" ? "Online" : "Offline";

            const lastSeen = document.createElement("small");

            lastSeen.className = "user-last-seen";
            lastSeen.dataset.lastSeenUser = user.id;

            lastSeen.textContent =
                status === "online"
                    ? `Последняя активность: ${formatLastSeen(user.last_seen_at)}`
                    : `Последний раз был: ${formatLastSeen(user.last_seen_at)}`;

            const blocked = document.createElement("small");
            blocked.textContent = user.is_blocked ? "Заблокирован" : "Активен";

            info.append(name, email, role, online, lastSeen, blocked);

            const actions = document.createElement("div");
            actions.className = "admin-user-actions";

            if (user.id !== currentProfile.id) {
                const blockButton = document.createElement("button");
                blockButton.textContent = user.is_blocked
                    ? "Разблокировать"
                    : "Заблокировать";

                blockButton.addEventListener("click", () => {
                    toggleUserBlock(user.id, !user.is_blocked);
                });

                const deleteButton = document.createElement("button");
                deleteButton.className = "delete-user-button";
                deleteButton.textContent = "Удалить";

                deleteButton.addEventListener("click", () => {
                    deleteUser(user.id, user.username);
                });

                actions.append(blockButton, deleteButton);
            }

            card.append(info, actions);
            container.appendChild(card);
        });
    } catch (error) {
        console.error("LOAD USERS ERROR:", error);
        menuAlert("Не удалось загрузить пользователей.");
    }
}

let adminRefreshInterval = null;

async function refreshAdminStatuses() {
    try {
        const { data: users, error } = await supabaseClient
            .from("profiles")
            .select("id, last_seen_at");

        if (error) throw error;

        users.forEach((user) => {
            const status = getUserStatus(user.last_seen_at);

            const statusElement = document.querySelector(
                `[data-status-user="${user.id}"]`,
            );

            const lastSeenElement = document.querySelector(
                `[data-last-seen-user="${user.id}"]`,
            );

            if (statusElement) {
                statusElement.className = `user-status ${status}`;

                statusElement.textContent =
                    status === "online" ? "Online" : "Offline";
            }

            if (lastSeenElement) {
                lastSeenElement.textContent = `${status === "online" ? "Последняя активность: " : "Последний раз был: "}${formatLastSeen(user.last_seen_at)}`;
            }
        });
    } catch (error) {
        console.error("STATUS REFRESH ERROR:", error);
    }
}

function startAdminRefresh() {
    if (adminRefreshInterval) {
        clearInterval(adminRefreshInterval);
    }

    adminRefreshInterval = setInterval(() => {
        if (
            currentProfile?.role === "admin" &&
            menuPanel?.classList.contains("active")
        ) {
            refreshAdminStatuses();
        }
    }, 5000);
}

// ======================================
// УДАЛЕНИЕ ПОЛЬЗОВАТЕЛЯ
// Вызывает защищённую Supabase Edge Function
// ======================================

async function deleteUser(userId, username) {
    if (!requireAdmin()) return;

    if (!confirm(`Удалить пользователя ${username || ""}?`)) {
        return;
    }

    try {
        const { data, error } = await supabaseClient.functions.invoke(
            "delete-user",
            {
                body: { userId },
            },
        );

        if (error) throw error;
        if (data?.error) throw new Error(data.error);

        menuAlert("Пользователь удалён.");

        await loadAdminUsers();
    } catch (error) {
        console.error("DELETE USER ERROR:", error);
        menuAlert("Не удалось удалить пользователя.");
    }
}

// ======================================
// ПОКАЗАТЬ ВСЕХ ПОЛЬЗОВАТЕЛЕЙ НА КАРТЕ
// ======================================

let userMapMarkers = [];

async function showAllUsersOnMap() {
    if (!requireAdmin()) return;

    if (!window.map) {
        menuAlert("Карта ещё не загружена.");
        return;
    }

    try {
        const { data: users, error } = await supabaseClient.from("profiles")
            .select(`
    id,
    username,
    email,
    role,
    gps_lat,
    gps_lon,
    last_seen_at
`);

        if (error) throw error;

        if (!users?.length) {
            menuAlert("Пользователи не найдены.");
            return;
        }

        // Удаляем старые маркеры
        userMapMarkers.forEach((marker) => marker.remove());
        userMapMarkers = [];

        let foundCoordinates = 0;

        users.forEach((user) => {

                // Не отображаем самого администратора
    if (user.id === currentProfile.id) return;
    
            const lat = Number(user.gps_lat);
            const lon = Number(user.gps_lon);

            // Проверяем координаты
            if (
                user.gps_lat === null ||
                user.gps_lon === null ||
                user.gps_lat === "" ||
                user.gps_lon === "" ||
                !Number.isFinite(lat) ||
                !Number.isFinite(lon) ||
                lat < -90 ||
                lat > 90 ||
                lon < -180 ||
                lon > 180 ||
                (lat === 0 && lon === 0)
            ) {
                return;
            }

            foundCoordinates++;

   
const status = getUserStatus(user.last_seen_at);

// Контейнер маркера
const markerElement = document.createElement("div");
markerElement.className = "comap-user-marker";

// CSS-круг
const circle = document.createElement("div");
circle.className = `comap-user-marker-icon ${status}`;

// Email под кругом
const email = document.createElement("div");
email.className = "comap-user-marker-email";
email.textContent = user.email || "";

// Добавляем элементы
markerElement.append(circle, email);

// Создаём Popup
const popupContent = document.createElement("div");
popupContent.className = "comap-user-popup-content";

const popupName = document.createElement("strong");
popupName.textContent = user.username || "Пользователь";

const popupEmail = document.createElement("div");
popupEmail.textContent = user.email || "";

const popupStatus = document.createElement("small");
popupStatus.textContent =
    status === "online" ? "Online" : "Offline";

popupContent.append(popupName, popupEmail, popupStatus);

const popup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: true,
    closeOnMove: false,
     offset: [0, -45],
    maxWidth: "260px"
}).setDOMContent(popupContent);

// Создаём маркер
const marker = new maplibregl.Marker({
    element: markerElement,
    anchor: "bottom"
})
    .setLngLat([lon, lat])
    .setPopup(popup)
    .addTo(window.map);

userMapMarkers.push(marker);

// Нажатие на маркер
markerElement.addEventListener("click", () => {
    window.map.flyTo({
        center: [lon, lat],
        zoom: 16,
        speed: 1.2
    });
});

        });

        const missingCoordinates = users.length - foundCoordinates;

        if (foundCoordinates === 0) {
            menuAlert(
                "Нет GPS-координат в базе данных. Пользователи не отображены.",
            );
            return;
        }

        closeComapMenu();

        if (missingCoordinates > 0) {
            menuAlert(
                `На карте: ${foundCoordinates}. Без GPS-координат: ${missingCoordinates}.`,
            );
        } else {
            menuAlert(
                `На карте отображены все пользователи: ${foundCoordinates}.`,
            );
        }
    } catch (error) {
        console.error("SHOW USERS MAP ERROR:", error);
        menuAlert("Не удалось отобразить пользователей на карте.");
    }
}

// ======================================
// КНОПКА ПОКАЗА ПОЛЬЗОВАТЕЛЕЙ НА КАРТЕ
// ======================================

document
    .getElementById("adminShowUsersMap")
    ?.addEventListener("click", showAllUsersOnMap);

// one

// ==============================
// БЛОКИРОВКА ПОЛЬЗОВАТЕЛЯ
// ==============================

async function toggleUserBlock(userId, blocked) {
    if (!requireAdmin()) return;

    const confirmation = confirm(
        blocked
            ? "Заблокировать этого пользователя?"
            : "Разблокировать этого пользователя?",
    );

    if (!confirmation) return;

    try {
        const { error } = await supabaseClien
            .from("profiles")
            .update({ is_blocked: blocked })
            .eq("id", userId);

        if (error) throw error;

        await loadAdminUsers();
    } catch (error) {
        console.error("BLOCK USER ERROR:", error);
        alert("Не удалось изменить статус пользователя.");
    }
}

// ==============================
// ADMIN: ПОЛЬЗОВАТЕЛИ
// ==============================

document.getElementById("adminUsers")?.addEventListener("click", () => {
    if (!requireAdmin()) return;

    loadAdminUsers();

    document.getElementById("admin-users")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
    });
});

// ==============================
// ADMIN: GPS
// ==============================

document.getElementById("adminGps")?.addEventListener("click", () => {
    if (!requireAdmin()) return;

    console.log("Открытие настроек GPS");

    // Здесь подключи свою GPS-панель
});

// ==============================
// ADMIN: JSON EDITOR
// ==============================

document.getElementById("adminJson")?.addEventListener("click", () => {
    if (!requireAdmin()) return;

    const jsonButton = document.getElementById("jsonedit");

    if (jsonButton) {
        jsonButton.click();
    } else {
        console.warn("Кнопка #jsonedit не найдена");
    }
});

// ==============================
// ADMIN: SYSTEM
// ==============================

document.getElementById("adminSystem")?.addEventListener("click", () => {
    if (!requireAdmin()) return;

    console.log("Открытие системных настроек");

    // Здесь подключи свою системную панель
});

// ==============================
// USER: LOCATION
// ==============================

document.getElementById("userLocation")?.addEventListener("click", () => {
    if (!currentProfile) return;

    if (window.map && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                window.map.flyTo({
                    center: [
                        position.coords.longitude,
                        position.coords.latitude,
                    ],
                    zoom: 16,
                    speed: 1.2,
                });
            },
            (error) => {
                console.error("GEOLOCATION ERROR:", error);
                alert("Не удалось получить местоположение.");
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    }
});

// ONLINE / OFFLINE
/*
async function updateMyLastSeen() {
    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError || !user) return;

    const { error } = await supabaseClient
        .from("profiles")
        .update({
            last_seen_at: new Date().toISOString()
        })
        .eq("id", user.id);

    if (error) {
        console.error("LAST SEEN ERROR:", error);
    }
}

// Первое обновление
updateMyLastSeen();*/
/*
async function updateMyLastSeen() {
    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError || !user) return;

    const { error } = await supabaseClient
        .from("profiles")
        .update({
            last_seen_at: new Date().toISOString()
        })
        .eq("id", user.id);

    if (error) {
        console.error("LAST SEEN ERROR:", error);
    }
}

updateMyLastSeen();

// Обновление каждые 10 секунд
setInterval(() => {
    if (document.visibilityState === "visible") {
        updateMyLastSeen();
    }
}, 10000);

// ==============================
// USER: MESSAGES
// ==============================

document.getElementById("userMessages")?.addEventListener("click", () => {
    if (!currentProfile) return;

    console.log("Открытие сообщений пользователя");

    // Здесь подключи панель сообщений
});
*/
// ==============================
// USER: SETTINGS
// ==============================

// ======================================
// ONLINE / OFFLINE
// ======================================

// ======================================
// ОБНОВЛЕНИЕ МОЕЙ АКТИВНОСТИ
// ======================================

let lastSeenInterval = null;

async function updateMyLastSeen() {
    try {
        if (!currentProfile?.id) return;

        const { error } = await supabaseClient
            .from("profiles")
            .update({
                last_seen_at: new Date().toISOString(),
            })
            .eq("id", currentProfile.id);

        if (error) {
            console.error("LAST SEEN ERROR:", error);
        }
    } catch (error) {
        console.error("ACTIVITY ERROR:", error);
    }
}

if (lastSeenInterval) {
    clearInterval(lastSeenInterval);
}

updateMyLastSeen();

let blockedCheckInterval = null;

function startBlockedCheck() {
    if (blockedCheckInterval) {
        clearInterval(blockedCheckInterval);
    }

    blockedCheckInterval = setInterval(async () => {
        if (!currentProfile?.id) return;

        try {
            const { data, error } = await supabaseClien
                .from("profiles")
                .select("is_blocked")
                .eq("id", currentProfile.id)
                .single();

            if (error) throw error;

            if (data?.is_blocked) {
                currentProfile.is_blocked = true;
                showBlockedScreen();
            } else {
                currentProfile.is_blocked = false;

                document
                    .getElementById("blocked-screen")
                    ?.classList.remove("active");

                document.body.style.overflow = "";
            }
        } catch (error) {
            console.error("BLOCK CHECK ERROR:", error);
        }
    }, 5000);
}

loadAdminUsers();
startAdminRefresh();

document.getElementById("userSettings")?.addEventListener("click", () => {
    if (!currentProfile) return;

    console.log("Открытие настроек пользователя");

    // Здесь подключи пользовательские настройки
});

// ======================================
// ВОССТАНОВЛЕНИЕ СЕССИИ ПРИ ПЕРЕЗАГРУЗКЕ
// ======================================

async function initializeUserSession() {
    try {
        const { data: authData, error: authError } =
            await supabaseClien.auth.getSession();

        if (authError) throw authError;

        const session = authData.session;

        if (!session?.user) {
            currentProfile = null;
            return;
        }

        const { data: profile, error } = await supabaseClien
            .from("profiles")
            .select("id, username, email, role, is_blocked")
            .eq("id", session.user.id)
            .single();

        if (error) throw error;

        if (!profile) {
            throw new Error("Профиль не найден");
        }

        // Восстанавливаем профиль
        currentProfile = profile;

        // Запускаем проверку блокировки
        if (profile.is_blocked) {
            showBlockedScreen();
        } else {
            document
                .getElementById("blocked-screen")
                ?.classList.remove("active");

            document.body.style.overflow = "";
        }

        // Запускаем мониторинг блокировки
        startBlockedCheck();

        // Обновляем активность только незаблокированного пользователя
/*
        if (!profile.is_blocked) {
            updateMyLastSeen();
            updateMyGPS();

            if (!lastSeenInterval) {
                lastSeenInterval = setInterval(() => {
                    if (
                        document.visibilityState === "visible" &&
                        !currentProfile?.is_blocked
                    ) {
                        updateMyLastSeen();
                        updateMyGPS();
                    }
                }, 10000);
            }
        }*/
        // ======================================
// GPS + ONLINE
// ======================================

if (!profile.is_blocked) {

    // Запускаем GPS
    startUserGPS();

    // Обновляем активность
    updateMyLastSeen();

    if (!lastSeenInterval) {
        lastSeenInterval = setInterval(() => {

            if (
                document.visibilityState === "visible" &&
                !currentProfile?.is_blocked
            ) {
                updateMyLastSeen();
            }

        }, 10000);
    }
}

        console.log("SESSION RESTORED:", profile.username);
    } catch (error) {
        console.error("SESSION RESTORE ERROR:", error);
    }
}

initializeUserSession();
