document.addEventListener("DOMContentLoaded", () => {
    console.log("REGISTER.JS LOADED");

    // ========================================
    // SUPABASE
    // ========================================

    const supabaseClient = window.spb || spb;

    if (!supabaseClient) {
        console.error("Supabase client не найден!");
        return;
    }

    // ========================================
    // ELEMENTS
    // ========================================

    const form = document.querySelector("[data-register-form]");

    if (!form) {
        console.error("Форма регистрации не найдена!");
        return;
    }

    const usernameInput = form.querySelector('[name="username"]');
    const emailInput = form.querySelector('[name="email"]');
    const passwordInput = form.querySelector('[name="password"]');
    const confirmPasswordInput = form.querySelector('[name="confirmPassword"]');

    const message = form.querySelector('[name="message"]');
    const submitButton = form.querySelector('button[type="submit"]');

    if (
        !usernameInput ||
        !emailInput ||
        !passwordInput ||
        !confirmPasswordInput ||
        !message ||
        !submitButton
    ) {
        console.error("Не найдены элементы формы регистрации!");
        return;
    }

    // ========================================
    // MESSAGE
    // ========================================

    function showMessage(text, success = false) {
        message.textContent = text;

        message.style.setProperty(
            "color",
            success ? "#4ade80" : "#ff3333",
            "important",
        );

        message.style.display = "block";
        message.style.fontSize = "13px";
        message.style.textAlign = "center";
    }

    function clearMessage() {
        message.textContent = "";
        message.style.display = "none";
    }

    // ========================================
    // VALIDATION
    // ========================================

    // Только английские символы ASCII
    function validCharacters(text) {
        return /^[\x20-\x7E]+$/.test(text);
    }

    // Username: обязательно английская буква
    // Разрешены английские буквы, цифры и _
    function validUsername(username) {
        return /^(?=.*[A-Za-z])[A-Za-z0-9_]{3,20}$/.test(username);
    }

    // Email
    function validEmail(email) {
        return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email);
    }

    // Пароль: английская буква + цифра + спецсимвол
    function validPassword(password) {
        return /^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])[\x21-\x7E]{8,}$/.test(
            password,
        );
    }

    // ========================================
    // PASSWORD SHOW / HIDE
    // ========================================

    document.querySelectorAll("[data-toggle-password]").forEach((button) => {
        button.addEventListener("click", () => {
            const selector = button.dataset.togglePassword;
            const input = document.querySelector(selector);

            if (!input) return;

            const visible = input.type === "password";

            input.type = visible ? "text" : "password";
            button.textContent = visible ? "Скрыть" : "Показать";
        });
    });

    // ========================================
    // REGISTER
    // ========================================

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        console.log("REGISTER SUBMIT STARTED");

        const username = usernameInput.value.trim();
        const email = emailInput.value.trim().toLowerCase();
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        clearMessage();

        // EMPTY FIELDS
        if (!username || !email || !password || !confirmPassword) {
            showMessage("Заполните все поля.");
            return;
        }

        // ENGLISH CHARACTERS ONLY
        if (
            !validCharacters(username) ||
            !validCharacters(email) ||
            !validCharacters(password) ||
            !validCharacters(confirmPassword)
        ) {
            showMessage(
                "Разрешены только английские буквы, цифры и спецсимволы.",
            );
            return;
        }

        // USERNAME
        if (!validUsername(username)) {
            showMessage(
                "Имя должно содержать английскую букву и иметь 3–20 символов.",
            );
            usernameInput.focus();
            return;
        }

        // EMAIL
        if (!validEmail(email)) {
            showMessage("Введите корректный Email.");
            emailInput.focus();
            return;
        }

        // PASSWORD
        if (!validPassword(password)) {
            showMessage(
                "Пароль: минимум 8 символов, английская буква, цифра и спецсимвол.",
            );
            passwordInput.focus();
            return;
        }

        // PASSWORD MATCH
        if (password !== confirmPassword) {
            showMessage("Пароли не совпадают!");
            confirmPasswordInput.focus();
            return;
        }

        // ========================================
        // SIGN UP
        // ========================================

        submitButton.disabled = true;
        submitButton.textContent = "Регистрация...";

        try {
            showMessage("Создание аккаунта...", true);

            const { data, error } = await supabaseClient.auth.signUp({
                email: email,
                password: password,

                options: {
                    data: {
                        username: username,
                    },

                    emailRedirectTo:
                        window.location.origin +
                        window.location.pathname.replace(
                            /[^/]*$/,
                            "index.html",
                        ),
                },
            });

            console.log("SIGNUP RESULT:", data);
            console.log("SIGNUP ERROR:", error);

            if (error) throw error;

            if (!data.user) {
                throw new Error("Не удалось создать аккаунт.");
            }

            // EMAIL CONFIRMATION
            if (!data.session) {
                alert(
                    "Регистрация успешна!\n\n" +
                        "Проверьте почту и подтвердите Email.",
                );

                //verify

                // verify

                window.location.href = "index.html";
                return;
            }

            // SUCCESS
            showMessage("Добро пожаловать, " + username + "!", true);

            form.reset();

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1200);
        } catch (error) {
            if (error.message?.includes("email rate limit exceeded")) {
                showMessage(
                    "Слишком много попыток регистрации. Попробуйте позже.",
                );

                return;
            }

            console.error("REGISTRATION ERROR:", error);

            let errorText = "Ошибка регистрации.";

            const errorMessage = error.message?.toLowerCase() || "";

            if (
                errorMessage.includes("already registered") ||
                errorMessage.includes("already exists") ||
                error.code === "23505"
            ) {
                errorText = "Этот Email или username уже используется.";
            } else if (errorMessage.includes("password")) {
                errorText = "Пароль не соответствует требованиям.";
            } else if (errorMessage.includes("email")) {
                errorText = "Ошибка Email. Проверьте правильность адреса.";
            } else {
                errorText = error.message || errorText;
            }

            showMessage(errorText);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Зарегистрироваться";
        }
    });

    console.log("REGISTER FORM CONNECTED");
});
