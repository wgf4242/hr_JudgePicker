# 专业评审评委抽取应用

一个用于管理评委信息并按照预设规则智能抽取评委的系统，确保评审过程的公平性和随机性。

## 项目结构

```
project_hr_JudgePicker2/
├── client/                 # 前端项目 (React + TypeScript + Ant Design)
├── backend/                # 后端项目 (FastAPI + Tortoise ORM)
├── database/               # 数据库脚本
│   └── init.sql           # 数据库初始化脚本
├── .trae/                  # 项目文档
│   └── documents/
│       ├── 产品需求文档.md
│       └── 技术架构文档.md
└── README.md
```

## 技术栈

### 前端
- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **UI框架**: Ant Design
- **路由**: React Router DOM
- **HTTP客户端**: Axios
- **包管理**: pnpm

### 后端
- **框架**: FastAPI
- **ORM**: Tortoise ORM
- **数据库**: MySQL 8.0
- **包管理**: uv
- **配置管理**: python-dotenv

## 快速开始

### 环境要求
- Node.js 18+
- Python 3.11+
- MySQL 8.0+
- pnpm
- uv

### 1. 数据库初始化

```bash
# 创建数据库并导入初始数据
mysql -u root -p < database/init.sql
```

### 2. 后端启动

```bash
cd backend

# 安装依赖（如果还没安装）
uv sync

# 启动后端服务
uv run main.py
```

后端服务将在 http://localhost:8000 启动

### 3. 前端启动

```bash
cd client

# 安装依赖（如果还没安装）
pnpm install

# 启动前端开发服务器
pnpm dev
```

前端应用将在 http://localhost:5173 启动

## 核心功能

1. **评委管理**：评委信息的增删改查、批量导入导出
2. **筛选规则管理**：创建和管理多个筛选规则，设置专业、层级、年龄比例
3. **评委抽取**：基于规则抽取评委，支持手动替换评委
4. **抽取结果管理**：查看、管理、命名已保存的抽取结果
5. **数据管理**：模板下载、批量数据导入功能

## 配置说明

### 后端配置 (backend/.env)

```env
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=judge_picker

# 应用配置
APP_HOST=0.0.0.0
APP_PORT=8000
DEBUG=True

# CORS配置
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 前端配置

- Vite配置了路径别名 `@` 指向 `src` 目录
- 配置了代理，`/api` 请求会转发到后端服务

## API文档

启动后端服务后，可以访问以下地址查看API文档：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 开发说明

- 前端使用 pnpm 作为包管理器
- 后端使用 uv 作为包管理器
- 数据库使用 MySQL，字符集为 utf8mb4
- 项目支持热重载开发
- 暂不需要登录验证，方便前期功能开发

## 许可证

MIT License

# AI初始提示词
```
专业评审评委抽取应用

1. 评委筛选规则
• 需要从库中筛选20名评委，并按专业、层级、年龄等比例分配。
• 评委包括以下层级：专家、二级工程师、一级工程师及管理人员。
• 45岁以下评委需占一定比例，确保随机性和公平性。
支持上传.管理.下载

2.抽取筛选规则管理
- 建立多个规则
- 抽取时有默认规则，并且可选其他的规则
3.抽取结果管理
* 抽取后支持更换某个评委(本次可以排除某评委,指定某评委),更换后应该仍使用原指标.
* 每次抽取可以保存，能命名、隐藏、显示全部	
## 模拟数据
单独脚本生成模拟数据。


1. 需要从库中筛选20名评委，并按专业、层级、年龄等比例分配。现在并不支持层级的数量设置。
2. 评委包括专家、二级工程师、一级工程师及管理人员。 你现在的数据里title是这个字段么？
3. 评委管理时需要能导出。
4. 批量导入评委 需要提供一个默认模板下载
5. 评委库的数据中没有  二级工程师、一级工程师、管理人员 全是专家。数据样本需要补充更多一些。表中数据清空 重新生成初始化数据。
6. 保存的抽取结果应该是一个文本快照形式的。不是关联原评委id的。
```
