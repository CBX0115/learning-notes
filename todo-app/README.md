# 待办事项 API 项目

一个用 Flask 写的入门级后端练手项目：前端页面通过 JavaScript 调用后端接口，数据保存在 SQLite 数据库中。

## 技术栈

- 后端：Python + Flask 3
- 数据库：SQLite（Python 内置，无需额外安装数据库服务）
- 前端：原生 HTML + CSS + JavaScript（无框架、无构建工具）

## 目录结构

```text
todo-app/
├── app.py                 后端主程序：路由、数据库操作、返回 JSON
├── requirements.txt       Python 依赖清单
├── templates/
│   └── index.html         页面结构
└── static/
    ├── style.css          页面样式
    └── script.js          前端交互：发送请求、渲染列表
```

## 运行方式

1. 安装依赖（只需一次）：

```bash
pip install -r requirements.txt
```

2. 启动服务：

```bash
python app.py
```

3. 浏览器访问：

```text
http://127.0.0.1:5000
```

`debug=True` 已开启，修改代码后服务会自动重启。

> 注意：`templates/index.html` 里有 `{{ url_for(...) }}` 这类 Flask 模板语法，必须通过 Flask 服务访问，直接双击打开 HTML 不会完整显示。

## 功能

- 新增待办事项
- 关键词查询输入后自动筛选（250 毫秒防抖）
- 按状态筛选：全部 / 未完成 / 已完成
- 点击复选框切换完成状态
- 删除待办事项（带确认提示）
- 顶部实时统计：全部、未完成、已完成

## 接口说明

| 方法 | 路径 | 说明 | 参数 / 请求体 |
|---|---|---|---|
| GET | `/` | 返回前端页面 | 无 |
| GET | `/api/todos` | 查询待办 | Query 参数：`q`（关键词）、`status`（all/active/completed） |
| POST | `/api/todos` | 新增待办 | JSON：`{"title": "内容"}` |
| PATCH | `/api/todos/<id>` | 切换完成状态 | JSON：`{"completed": true}` |
| DELETE | `/api/todos/<id>` | 删除待办 | 无 |

返回示例：

```json
[
  {
    "id": 1,
    "title": "学习 Flask 路由",
    "completed": 0,
    "created_at": "2026-12-07 06:06:18"
  }
]
```

错误返回示例：

```json
{"error": "待办内容不能为空"}
```

HTTP 状态码：200 成功，201 创建成功，400 参数错误，404 资源不存在。

## 数据库

首次运行时 `app.py` 会自动创建 `todos.db`：

| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER | 主键，自增 |
| title | TEXT | 待办内容，不能为空 |
| completed | INTEGER | 0 未完成，1 已完成 |
| created_at | TEXT | 创建时间 |

## 代码阅读顺序建议

1. `app.py`：先看 `@app.get("/")`，再看四个 API 路由
2. `index.html`：看表单、`ul#todo-list`、查询输入框
3. `script.js`：先看 `loadTodos()`，再看各个事件监听

<u>**事件监听挂在 `ul` 上，不是挂在每个复选框上**。因为列表每次都会重新渲染，旧节点会被清掉；挂在不会消失的父元素 `ul` 上，叫“事件委托”，一直有效</u>

## 可以继续练的改动

- 给待办加「编辑标题」功能
- 查询时忽略大小写（SQLite 的 LIKE 默认已不区分英文大小写）
- 把删除确认改成页面内自定义弹窗
- 用 FastAPI 重写后端，对比两者的写法差异
