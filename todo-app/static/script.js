const API_URL = "/api/todos";

const form = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const searchInput = document.getElementById("search-input");
const statusFilter = document.getElementById("status-filter");
const todoList = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const emptyText = document.getElementById("empty-text");
const resultCount = document.getElementById("result-count");
const message = document.getElementById("message");
const totalCount = document.getElementById("total-count");
const activeCount = document.getElementById("active-count");
const completedCount = document.getElementById("completed-count");

let searchTimer;

/**
 * 统一发送请求。
 * fetch 返回的 response.ok 表示 HTTP 状态码是否为 200~299。
 */
async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "请求失败，请稍后重试");
    }

    return data;
}

function showMessage(text) {
    message.textContent = text;
}

/**
 * 从后端获取待办列表。
 * 第一个请求带查询条件，第二个请求用于统计全部数量。
 */
async function loadTodos() {
    showMessage("");

    const params = new URLSearchParams();
    const keyword = searchInput.value.trim();

    if (keyword) {
        params.set("q", keyword);
    }
    params.set("status", statusFilter.value);

    try {
        const [todos, allTodos] = await Promise.all([
            apiRequest(`${API_URL}?${params.toString()}`),
            apiRequest(API_URL),
        ]);

        renderTodos(todos);
        renderStats(allTodos);
    } catch (error) {
        showMessage(error.message);
    }
}

function renderStats(allTodos) {
    const completed = allTodos.filter((todo) => todo.completed).length;

    totalCount.textContent = allTodos.length;
    activeCount.textContent = allTodos.length - completed;
    completedCount.textContent = completed;
}

function renderTodos(todos) {
    // 清空旧列表，避免重复渲染
    todoList.replaceChildren();
    resultCount.textContent = `共 ${todos.length} 条`;

    if (todos.length === 0) {
        emptyState.hidden = false;

        if (searchInput.value.trim() || statusFilter.value !== "all") {
            emptyText.textContent = "没有找到符合条件的待办事项。";
        } else {
            emptyText.textContent = "还没有待办事项，先添加一条吧。";
        }
        return;
    }

    emptyState.hidden = true;

    for (const todo of todos) {
        const item = document.createElement("li");
        item.className = "todo-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "todo-checkbox";
        checkbox.checked = Boolean(todo.completed);
        checkbox.dataset.id = todo.id;
        checkbox.setAttribute("aria-label", `标记“${todo.title}”为${todo.completed ? "未完成" : "已完成"}`);

        const title = document.createElement("span");
        title.className = "todo-title";
        title.textContent = todo.title;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.dataset.id = todo.id;
        deleteButton.textContent = "删除";

        if (todo.completed) {
            item.classList.add("is-completed");
        }

        item.append(checkbox, title, deleteButton);
        todoList.appendChild(item);
    }
}

// 新增待办
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = todoInput.value.trim();
    if (!title) {
        showMessage("请先输入待办内容");
        return;
    }

    const submitButton = form.querySelector("button[type='submit']");
    submitButton.disabled = true;

    try {
        await apiRequest(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title }),
        });

        todoInput.value = "";
        await loadTodos();
        todoInput.focus();
    } catch (error) {
        showMessage(error.message);
    } finally {
        submitButton.disabled = false;
    }
});

// 查询窗口：停止输入 250 毫秒后再请求，避免每敲一个字都请求一次
searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadTodos, 250);
});

// 状态下拉框
statusFilter.addEventListener("change", loadTodos);

// 完成 / 取消完成
todoList.addEventListener("change", async (event) => {
    if (!event.target.matches(".todo-checkbox")) {
        return;
    }

    const id = event.target.dataset.id;

    try {
        await apiRequest(`${API_URL}/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ completed: event.target.checked }),
        });

        await loadTodos();
    } catch (error) {
        showMessage(error.message);
        await loadTodos();
    }
});

// 删除待办
todoList.addEventListener("click", async (event) => {
    if (!event.target.matches(".delete-button")) {
        return;
    }

    if (!window.confirm("确定删除这条待办吗？")) {
        return;
    }

    const id = event.target.dataset.id;

    try {
        await apiRequest(`${API_URL}/${id}`, { method: "DELETE" });
        await loadTodos();
    } catch (error) {
        showMessage(error.message);
    }
});

// 页面打开时加载一次
loadTodos();
