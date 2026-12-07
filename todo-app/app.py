from flask import Flask, request, jsonify, render_template
import sqlite3
from pathlib import Path

# Flask 会默认从项目根目录的 templates 和 static 文件夹找页面资源
app = Flask(__name__)

# 数据库文件保存在程序旁边，数据不会因为重启而丢失
BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "todos.db"


def get_db_connection():
    """打开数据库连接。row_factory 让查询结果可以按列名读取。"""
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """第一次运行时自动创建数据表。"""
    conn = get_db_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                completed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


# 程序启动时先确保数据表存在
init_db()


@app.get("/")
def index():
    """访问首页时，把前端页面返回给浏览器。"""
    return render_template("index.html")


@app.get("/api/todos")
def get_todos():
    """查询待办事项。支持 q 关键词和 status 状态筛选。"""
    keyword = request.args.get("q", "").strip()
    status = request.args.get("status", "all")

    sql = "SELECT * FROM todos"
    conditions = []
    params = []

    # 关键词查询：例如 q=学习，会找出标题里包含“学习”的待办
    if keyword:
        conditions.append("title LIKE ?")
        params.append(f"%{keyword}%")

    # 状态查询：all / active / completed
    if status == "active":
        conditions.append("completed = 0")
    elif status == "completed":
        conditions.append("completed = 1")

    if conditions:
        sql += " WHERE " + " AND ".join(conditions)

    sql += " ORDER BY created_at DESC, id DESC"

    conn = get_db_connection()
    try:
        rows = conn.execute(sql, params).fetchall()
        todos = [dict(row) for row in rows]
    finally:
        conn.close()

    return jsonify(todos)


@app.post("/api/todos")
def create_todo():
    """新增一条待办事项。"""
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()

    if not title:
        return jsonify({"error": "待办内容不能为空"}), 400
    if len(title) > 200:
        return jsonify({"error": "待办内容不能超过 200 个字符"}), 400

    conn = get_db_connection()
    try:
        cursor = conn.execute("INSERT INTO todos (title) VALUES (?)", (title,))
        conn.commit()
        todo_id = cursor.lastrowid
    finally:
        conn.close()

    return jsonify({"id": todo_id, "title": title, "completed": 0}), 201


@app.patch("/api/todos/<int:todo_id>")
def update_todo(todo_id):
    """把一条待办标记为完成或未完成。"""
    data = request.get_json(silent=True) or {}
    if "completed" not in data:
        return jsonify({"error": "缺少 completed 字段"}), 400

    completed = 1 if data["completed"] else 0

    conn = get_db_connection()
    try:
        cursor = conn.execute(
            "UPDATE todos SET completed = ? WHERE id = ?",
            (completed, todo_id),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "待办事项不存在"}), 404
        conn.commit()
    finally:
        conn.close()

    return jsonify({"id": todo_id, "completed": completed})


@app.delete("/api/todos/<int:todo_id>")
def delete_todo(todo_id):
    """删除一条待办事项。"""
    conn = get_db_connection()
    try:
        cursor = conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "待办事项不存在"}), 404
        conn.commit()
    finally:
        conn.close()

    return jsonify({"message": "删除成功"})


if __name__ == "__main__":
    # debug=True 适合学习阶段：改代码后服务会自动重启，报错信息也更详细
    app.run(debug=True)
