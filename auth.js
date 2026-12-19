const supabaseClient = spb;

const authPage = document.querySelector(".auth-page");
/*
function animateLoginSuccess() {
    authPage.style.transition = "transform 0.8s ease, opacity 0.8s ease";

    authPage.style.transform = "translateY(300%)";
    authPage.style.opacity = "0";

    setTimeout(() => {
        authPage.style.display = "none";

        // Показываем карту
        document.body.classList.add("authenticated");
    }, 850);
}*/



function hideSessionCheck() {
    const overlay = document.getElementById("session-check-overlay");

    if (!overlay) return;

    overlay.classList.add("hidden");

    setTimeout(() => {
        overlay.style.display = "none";
    }, 350);
}






function animateLoginSuccess() {
    const authPage = document.querySelector(".auth-page");
    const mapContainer = document.getElementById("map");

    if (!authPage || !mapContainer) return;

    authPage.style.transition =
        "transform 0.8s ease, opacity 0.8s ease";

    authPage.style.transform = "translateY(300%)";
    authPage.style.opacity = "0";

    setTimeout(() => {

        authPage.style.display = "none";

        mapContainer.style.display = "block";

        document.body.classList.add("authenticated");

        // Обновляем размеры карты
        setTimeout(() => {
            if (window.map) {
                window.map.resize();
            }
        }, 150);

    }, 850);
}





/*
function animateLoginSuccess() {
    authPage.style.transition = "transform 0.8s ease, opacity 0.8s ease";

    authPage.style.transform = "translateY(300%)";
    authPage.style.opacity = "0";

    setTimeout(() => {
        authPage.style.display = "none";

        // Показываем карту
        document.body.classList.add("authenticated");

        const mapContainer = document.getElementById("map");

        if (mapContainer) {
            mapContainer.style.display = "block";
        }

        // Обновляем размеры MapLibre
        setTimeout(() => {
            if (window.map) {
                window.map.resize();
            }
        }, 100);
    }, 850);
}*/
/*
async function checkAuth() {
    const authPage = document.querySelector(".auth-page");
    const map = document.querySelector("#map");

    // По умолчанию скрываем карту
    document.body.classList.remove("authenticated");

    if (map) map.style.display = "none";
    if (authPage) authPage.style.display = "flex";

    try {
        // 1. Проверяем сохранённую сессию
        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError) throw sessionError;

        if (!sessionData.session) {
            console.log("Сессия отсутствует");
            return;
        }

        // 2. Проверяем пользователя непосредственно на сервере
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            throw new Error("INVALID_SESSION");
        }

        const userId = userData.user.id;

        // 3. Проверяем существование профиля в базе
        const { data: profile, error: profileError } = await supabaseClient
            .from("profiles")
            .select("id")
            .eq("id", userId)
            .maybeSingle();

        if (profileError) {
            console.error("Ошибка проверки профиля:", profileError);
            throw new Error("PROFILE_CHECK_FAILED");
        }

        // 4. Если профиль удалён — закрываем доступ
        if (!profile) {
            console.warn("Пользователь отсутствует в profiles");

            throw new Error("PROFILE_NOT_FOUND");
        }

        // 5. Все проверки пройдены
        console.log("Авторизация подтверждена:", userData.user.email);

        animateLoginSuccess();
    } catch (error) {
        console.error("Проверка авторизации:", error);

        // Удаляем сохранённую сессию
        await supabaseClient.auth.signOut();

        // Показываем страницу входа
        if (authPage) authPage.style.display = "flex";

        if (map) map.style.display = "none";

        document.body.classList.remove("authenticated");
    }
}*/
/*

async function checkAuth() {
    const authPage = document.querySelector(".auth-page");
    const mapContainer = document.getElementById("map");

    // По умолчанию закрываем карту
    showLoginPage();

    try {
        // 1. Проверяем сессию
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            console.log("Сессия отсутствует");
            return;
        }

        // 2. Проверяем пользователя на сервере
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            throw new Error("INVALID_SESSION");
        }

        // 3. Проверяем профиль и блокировку
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("id, is_blocked")
                .eq("id", userData.user.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            throw new Error("PROFILE_NOT_FOUND");
        }*/

        // 4. Проверяем блокировку
       /* if (profile.is_blocked === true) {
            console.warn("Пользователь заблокирован");

            await supabaseClient.auth.signOut({
                scope: "local"
            });

            showLoginPage();
            return;
        }*//*

if (profile.is_blocked === true) {
    showBlockedScreen();
    return;
}

        // 5. Пользователь разрешён
        console.log("Авторизация подтверждена:", userData.user.email);

        animateLoginSuccess();

    } catch (error) {
         console.error("AUTH CHECK ERROR:", error);
    showLoginPage();

        // Закрываем локальную сессию
        try {
            await supabaseClient.auth.signOut({
                scope: "local"
            });
        } catch (signOutError) {
            console.error("SIGN OUT ERROR:", signOutError);
        }

        // Даже если выход не удался,
        // не показываем карту
        showLoginPage();
    }
}*/

/*
async function checkAuth() {
    const authPage = document.querySelector(".auth-page");
    const mapContainer = document.getElementById("map");

    showLoginPage();

    try {
        // 1. Проверяем сохранённую сессию
        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            console.log("Активная сессия не найдена");
            return;
        }

        // 2. Проверяем пользователя на сервере
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) throw userError;

        if (!userData.user) {
            throw new Error("INVALID_SESSION");
        }

        // 3. Проверяем профиль
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("id, is_blocked")
                .eq("id", userData.user.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            throw new Error("PROFILE_NOT_FOUND");
        }

        // 4. Проверяем блокировку
        if (profile.is_blocked === true) {
            showBlockedScreen();
            return;
        }

        // 5. Активная сессия найдена
        console.log("Активная сессия подтверждена");

        animateLoginSuccess();

    } catch (error) {
        console.error("AUTH CHECK ERROR:", error);

        try {
            await supabaseClient.auth.signOut({
                scope: "local"
            });
        } catch (signOutError) {
            console.error("SIGN OUT ERROR:", signOutError);
        }

        showLoginPage();

    } finally {
        // Окно исчезает при любом результате
        hideSessionCheck();
    }
}
*/


async function checkAuth() {
    const authPage = document.querySelector(".auth-page");
    const mapContainer = document.getElementById("map");

    showLoginPage();

    try {
        // 1. Получаем локально сохранённую сессию
        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            console.log("Активная сессия не найдена");
            return;
        }

        // 2. Проверяем интернет
        if (!navigator.onLine) {
            console.log("Нет интернета. Сохраняем сессию.");
            return;
        }

        // 3. Проверяем пользователя на сервере
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError) {
            throw userError;
        }

        if (!userData.user) {
            throw new Error("INVALID_SESSION");
        }

        // 4. Проверяем профиль
        const { data: profile, error: profileError } =
            await supabaseClient
                .from("profiles")
                .select("id, is_blocked")
                .eq("id", userData.user.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
            throw new Error("PROFILE_NOT_FOUND");
        }

        // 5. Проверяем блокировку
        if (profile.is_blocked === true) {
            showBlockedScreen();
            return;
        }

        // 6. Авторизация успешна
        console.log("Сессия подтверждена");

        animateLoginSuccess();

    } catch (error) {
        console.error("AUTH CHECK ERROR:", error);

        // При сетевой ошибке НЕ удаляем сессию
        const networkError =
            !navigator.onLine ||
            error.name === "TypeError" ||
            error.message?.includes("fetch") ||
            error.message?.includes("Network");

        if (networkError) {
            console.warn("Сетевая ошибка. Сессия сохранена.");
            return;
        }

        // Удаляем сессию только при подтверждённой
        // недействительности авторизации
        if (
            error.message === "INVALID_SESSION" ||
            error.message === "PROFILE_NOT_FOUND"
        ) {
            await supabaseClient.auth.signOut({
                scope: "local"
            });
        }

        showLoginPage();

    } finally {
        hideSessionCheck();
    }
}


// Принудительно показываем страницу входа
function showLoginPage() {
    const authPage = document.querySelector(".auth-page");
    const mapContainer = document.getElementById("map");

    document.body.classList.remove("authenticated");

    if (mapContainer) {
        mapContainer.style.display = "none";
    }

    if (authPage) {
        authPage.style.display = "flex";
        authPage.style.opacity = "1";
        authPage.style.transform = "translateY(0)";
    }
}


// Проверяем авторизацию после загрузки страницы
function initSessionCheck() {
    const overlay = document.getElementById("session-check-overlay");

    if (!overlay) {
        console.error("Окно session-check-overlay не найдено!");
        checkAuth();
        return;
    }

    // Показываем окно проверки
    overlay.style.display = "flex";
    overlay.classList.remove("hidden");

    // Запускаем проверку
    checkAuth();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSessionCheck, {
        once: true
    });
} else {
    initSessionCheck();
}

function initAuthForms() {
    if (!supabaseClient) {
        console.error("Supabase client не найден. Проверь bridge.js");
        return;
    }

    // ========================================
    // ELEMENTS
    // ========================================

    const loginSection = document.getElementById("loginForm");
    const recoverSection = document.getElementById("recoverForm");
    const newPasswordSection = document.getElementById("newPasswordForm");

    const loginForm = document.querySelector("[data-login-form]");
    const resetEmailForm = document.getElementById("resetEmailForm");
    const updatePasswordForm = document.getElementById("updatePasswordForm");

    const showRecover = document.getElementById("showRecover");
    const backToLogin = document.getElementById("backToLogin");

    const recoverMessage = document.getElementById("recoverMessage");
    const passwordMessage = document.getElementById("passwordMessage");

    // ========================================
    // SHOW SECTION
    // ========================================

    function showSection(section) {
        [loginSection, recoverSection, newPasswordSection].forEach((item) =>
            item?.classList.add("hidden"),
        );

        section?.classList.remove("hidden");
    }

    // ========================================
    // MESSAGE
    // ========================================

    function showMessage(element, message, type = "error") {
        if (!element) return;

        element.textContent = message;
        element.className = `auth-message ${type}`;
    }

    function clearMessage(element) {
        if (!element) return;

        element.textContent = "";
        element.className = "auth-message";
    }

    // ========================================
    // PASSWORD SHOW / HIDE
    // ========================================

    document.querySelectorAll("[data-toggle-password]").forEach((button) => {
        button.addEventListener("click", () => {
            const selector = button.dataset.togglePassword;
            const input = document.querySelector(selector);

            if (!input) return;

            const isPassword = input.type === "password";

            input.type = isPassword ? "text" : "password";
            button.textContent = isPassword ? "Скрыть" : "Показать";
        });
    });

    // ========================================
    // LOGIN SUCCESS ANIMATION
    // ========================================

    // ========================================
    // LOGIN
    // ========================================
    /*
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = loginForm.elements.email.value.trim();
            const password = loginForm.elements.password.value;

            const message = loginForm.querySelector('[name="message"]');
            const submitButton = loginForm.querySelector('[type="submit"]');

            message.textContent = "";
            message.className = "";

            if (!email || !password) {
                showMessage(message, "Заполните все поля.");
                return;
            }

            submitButton.disabled = true;
            submitButton.textContent = "Вход...";

            try {
                const { data, error } =
                    await supabaseClient.auth.signInWithPassword({
                        email,
                        password,
                    });

                if (error) throw error;

                if (!data.session || !data.user) {
                    throw new Error("Не удалось создать сессию.");
                }

                // Сессия уже сохранена Supabase.
                // Проверяем, что профиль пользователя доступен.

                const { data: profile, error: profileError } =
                    await supabaseClient
                        .from("profiles")
                        .select("id")
                        .eq("id", data.user.id)
                        .maybeSingle();

                if (profileError) {
                    throw profileError;
                }

                if (!profile) {
                    await supabaseClient.auth.signOut();

                    throw new Error("PROFILE_NOT_FOUND");
                }

                message.textContent = "Вход выполнен успешно.";
                message.className = "auth-message success";

                // Анимация и переход на карту
                setTimeout(() => {
                    animateLoginSuccess();
                }, 350);
            } catch (error) {
                console.error("Login error:", error);

                let errorText = "Не удалось войти.";

                if (error.message === "PROFILE_NOT_FOUND") {
                    errorText = "Ваш аккаунт удалён или не существует.";
                }

                if (error.message?.includes("Invalid login credentials")) {
                    errorText = "Неверный email или пароль.";
                }

                if (error.message?.includes("Email not confirmed")) {
                    errorText = "Подтвердите email через письмо.";
                }

                showMessage(message, errorText);

                submitButton.disabled = false;
                submitButton.textContent = "Войти";
            }
        });
    }
*/
    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = loginForm.elements.email.value.trim();
            const password = loginForm.elements.password.value;

            const message = loginForm.querySelector('[name="message"]');
            const submitButton = loginForm.querySelector('[type="submit"]');

            message.textContent = "";
            message.className = "";

            if (!email || !password) {
                showMessage(message, "Заполните все поля.");
                return;
            }

            submitButton.disabled = true;
            submitButton.textContent = "Вход...";

            try {
                // 1. Авторизация
                const { data, error } =
                    await supabaseClient.auth.signInWithPassword({
                        email,
                        password,
                    });

                if (error) throw error;

                if (!data.session || !data.user) {
                    throw new Error("SESSION_ERROR");
                }

                // 2. Проверка профиля
                const { data: profile, error: profileError } =
                    await supabaseClient
                        .from("profiles")
                        .select("id, is_blocked")
                        .eq("id", data.user.id)
                        .maybeSingle();

                if (profileError) throw profileError;

                if (!profile) {
                    throw new Error("PROFILE_NOT_FOUND");
                }

                // 3. Проверка блокировки
                if (profile.is_blocked === true) {
                    throw new Error("USER_BLOCKED");
                }

                // 4. Успешный вход
                message.textContent = "Вход выполнен успешно.";
                message.className = "auth-message success";

                setTimeout(() => {
                    animateLoginSuccess();
                }, 350);
            } catch (error) {
                console.error("LOGIN ERROR:", error);

                // Если авторизация уже создала сессию,
                // но проверка профиля не прошла — закрываем её.
                await supabaseClient.auth.signOut();

                let errorText = "Не удалось войти.";

                if (error.message === "PROFILE_NOT_FOUND") {
                    errorText = "Ваш аккаунт удалён или не существует.";
                } else if (error.message === "USER_BLOCKED") {
                    errorText = "Ваш аккаунт заблокирован администратором.";
                } else if (error.message === "SESSION_ERROR") {
                    errorText = "Не удалось создать сессию.";
                } else if (
                    error.message?.includes("Invalid login credentials")
                ) {
                    errorText = "Неверный Email или пароль.";
                } else if (error.message?.includes("Email not confirmed")) {
                    errorText = "Подтвердите Email через письмо.";
                }

                showMessage(message, errorText);
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = "Войти";
            }
        });
    }

    // ========================================
    // OPEN RECOVERY
    // ========================================

    showRecover?.addEventListener("click", () => {
        clearMessage(recoverMessage);
        showSection(recoverSection);
    });

    // ========================================
    // BACK TO LOGIN
    // ========================================

    backToLogin?.addEventListener("click", () => {
        clearMessage(recoverMessage);
        showSection(loginSection);
    });

    // ========================================
    // SEND RECOVERY EMAIL
    // ========================================

    if (resetEmailForm) {
        resetEmailForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = resetEmailForm.elements.email.value.trim();
            const button = resetEmailForm.querySelector('[type="submit"]');

            clearMessage(recoverMessage);

            button.disabled = true;
            button.textContent = "Отправка...";

            try {
                const redirectTo = new URL("index.html", window.location.href)
                    .href;

                const { error } =
                    await supabaseClient.auth.resetPasswordForEmail(email, {
                        redirectTo,
                    });

                if (error) throw error;

                showMessage(
                    recoverMessage,
                    "Ссылка для восстановления отправлена на вашу почту.",
                    "success",
                );
            } catch (error) {
                console.error("Recovery error:", error);

                showMessage(
                    recoverMessage,
                    error.message || "Ошибка отправки письма.",
                );
            } finally {
                button.disabled = false;
                button.textContent = "Отправить ссылку";
            }
        });
    }

    // ========================================
    // PASSWORD RECOVERY EVENT
    // ========================================

    supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY" && session) {
            showSection(newPasswordSection);
        }
    });

    // ========================================
    // UPDATE PASSWORD
    // ========================================

    if (updatePasswordForm) {
        updatePasswordForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const password = updatePasswordForm.elements["new-password"].value;

            const confirmPassword =
                updatePasswordForm.elements["confirm-password"].value;

            const button = updatePasswordForm.querySelector('[type="submit"]');

            clearMessage(passwordMessage);

            if (password.length < 8) {
                showMessage(
                    passwordMessage,
                    "Пароль должен содержать минимум 8 символов.",
                );

                return;
            }

            if (password !== confirmPassword) {
                showMessage(passwordMessage, "Пароли не совпадают.");

                return;
            }

            button.disabled = true;
            button.textContent = "Сохранение...";

            try {
                const { error } = await supabaseClient.auth.updateUser({
                    password,
                });

                if (error) throw error;

                showMessage(
                    passwordMessage,
                    "Пароль успешно изменён. Теперь можете войти.",
                    "success",
                );

                updatePasswordForm.reset();

                setTimeout(async () => {
                    await supabaseClient.auth.signOut();

                    window.history.replaceState(
                        {},
                        document.title,
                        window.location.pathname,
                    );

                    showSection(loginSection);
                }, 1800);
            } catch (error) {
                console.error("Password update error:", error);

                showMessage(
                    passwordMessage,
                    error.message || "Не удалось изменить пароль.",
                );
            } finally {
                button.disabled = false;
                button.textContent = "Сохранить пароль";
            }
        });
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuthForms, {
        once: true
    });
} else {
    initAuthForms();
}