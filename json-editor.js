const jsonEditor = (() => {

    const BUCKET = "coMap";
    const FILE = "coords.json";

    const openButton = document.getElementById("jsonedit");
    const overlay = document.getElementById("json-editor-overlay");
    const closeButton = document.getElementById("json-editor-close");

    const textarea = document.getElementById("json-editor-input");
    const status = document.getElementById("json-editor-status");

    const saveButton = document.getElementById("json-editor-save");
    const reloadButton = document.getElementById("json-editor-reload");

    if (!openButton || !overlay || !textarea) {
        console.error("JSON Editor: HTML elements not found");
        return;
    }

    let isAdmin = false;

    function setStatus(message, type = "normal") {
        status.textContent = message;

        status.style.color =
            type === "success" ? "#55d68b" :
            type === "error" ? "#ff5555" :
            "#999";
    }

    // Проверка администратора
    async function checkAdmin() {

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            throw new Error("Необходимо авторизоваться.");
        }

        const { data: profile, error } = await supabaseClient
            .from("profiles")
            .select("role")
            .eq("id", userData.user.id)
            .maybeSingle();

        if (error) throw error;

        if (!profile || profile.role !== "admin") {
            throw new Error("Нет доступа. Только администратор.");
        }

        isAdmin = true;

        return true;
    }

    // Открытие редактора
    async function openEditor() {

        try {
            await checkAdmin();

            overlay.classList.add("active");

            await loadJSON();

        } catch (error) {

            console.error("JSON EDITOR:", error);

            alert(error.message);

        }
    }

    // Закрытие редактора
    function closeEditor() {
        overlay.classList.remove("active");
    }

    // Загрузка JSON
    async function loadJSON() {

        try {

            setStatus("Загрузка coords.json...");

            textarea.value = "";

            const { data, error } = await supabaseClient
                .storage
                .from(BUCKET)
                .download(FILE);

            if (error) throw error;

            const content = await data.text();

            // Проверяем JSON
            const parsed = JSON.parse(content);

            textarea.value = JSON.stringify(parsed, null, 4);

            setStatus("JSON успешно загружен", "success");

        } catch (error) {

            console.error("JSON LOAD ERROR:", error);

            setStatus(error.message || "Ошибка загрузки JSON", "error");

        }
    }

    // Сохранение JSON
    async function saveJSON() {

        if (!isAdmin) {
            setStatus("Нет прав администратора", "error");
            return;
        }

        try {

            saveButton.disabled = true;

            setStatus("Проверка JSON...");

            // Проверяем синтаксис
            const parsed = JSON.parse(textarea.value);

            const content = JSON.stringify(parsed, null, 4);

            const file = new Blob(
                [content],
                { type: "application/json" }
            );

            setStatus("Сохранение в Supabase...");

            const { data, error } = await supabaseClient
                .storage
                .from(BUCKET)
                .upload(FILE, file, {
                    contentType: "application/json",
                    upsert: true,
                    cacheControl: "0"
                });

            if (error) throw error;

            textarea.value = content;

            setStatus("JSON успешно сохранён!", "success");

            console.log("Storage updated:", data);

        } catch (error) {

            console.error("JSON SAVE ERROR:", error);

            setStatus(
                error instanceof SyntaxError
                    ? "Ошибка JSON: проверь скобки и запятые"
                    : error.message || "Ошибка сохранения",
                "error"
            );

        } finally {

            saveButton.disabled = false;

        }
    }

    // События
    openButton.addEventListener("click", openEditor);

    closeButton?.addEventListener("click", closeEditor);

    reloadButton?.addEventListener("click", async () => {

        try {
            await checkAdmin();
            await loadJSON();
        } catch (error) {
            setStatus(error.message, "error");
        }

    });

    saveButton?.addEventListener("click", saveJSON);

    // Закрытие по нажатию вне окна
    overlay.addEventListener("click", (e) => {

        if (e.target === overlay) {
            closeEditor();
        }

    });

    // Закрытие по Escape
    document.addEventListener("keydown", (e) => {

        if (
            e.key === "Escape" &&
            overlay.classList.contains("active")
        ) {
            closeEditor();
        }

    });

    return {
        open: openEditor,
        close: closeEditor,
        reload: loadJSON,
        save: saveJSON
    };

})();