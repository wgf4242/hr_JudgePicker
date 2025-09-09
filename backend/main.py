from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from tortoise.contrib.fastapi import register_tortoise
import uvicorn
import os
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 导入路由
from routers import judges, rules, extract, results, data

app = FastAPI(title="专业评审评委抽取系统", version="1.0.0")

# 配置CORS
allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(judges.router)
app.include_router(rules.router)
app.include_router(extract.router)
app.include_router(results.router)
app.include_router(data.router)

# 构建MySQL连接字符串
db_host = os.getenv("DB_HOST", "localhost")
db_port = os.getenv("DB_PORT", "3306")
db_user = os.getenv("DB_USER", "root")
db_password = os.getenv("DB_PASSWORD", "root")
db_name = os.getenv("DB_NAME", "judge_picker")

db_url = f"mysql://{db_user}:{db_password}@{db_host}:{db_port}/{db_name}"

# 注册Tortoise ORM
register_tortoise(
    app,
    db_url=db_url,
    modules={"models": ["models"]},
    generate_schemas=True,
    add_exception_handlers=True,
)

@app.get("/")
async def root():
    return {"message": "专业评审评委抽取系统 API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "系统运行正常"}

if __name__ == "__main__":
    import os
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("APP_HOST", "0.0.0.0"),
        port=int(os.getenv("APP_PORT", 8000)),
        reload=os.getenv("DEBUG", "False").lower() == "true"
    )