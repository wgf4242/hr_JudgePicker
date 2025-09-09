from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from typing import List, Optional
from pydantic import BaseModel
from models import Judge
from tortoise.expressions import Q
import pandas as pd
import io
import json

router = APIRouter(prefix="/api/judges", tags=["评委管理"])

class JudgeCreate(BaseModel):
    name: str
    major: str
    level: str
    age: int
    phone: Optional[str] = None
    email: Optional[str] = None
    work_unit: Optional[str] = None

class JudgeUpdate(BaseModel):
    name: Optional[str] = None
    major: Optional[str] = None
    level: Optional[str] = None
    age: Optional[int] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    work_unit: Optional[str] = None

class JudgeResponse(BaseModel):
    id: int
    name: str
    major: str
    level: str
    age: int
    phone: Optional[str]
    email: Optional[str]
    work_unit: Optional[str]
    created_at: str

class JudgeListResponse(BaseModel):
    total: int
    data: List[JudgeResponse]

@router.get("/", response_model=JudgeListResponse)
async def get_judges(
    page: int = 1,
    size: int = 20,
    search: Optional[str] = None,
    major: Optional[str] = None,
    level: Optional[str] = None
):
    """获取评委列表"""
    query = Judge.all()
    
    # 搜索过滤
    if search:
        query = query.filter(
            Q(name__icontains=search) | 
            Q(major__icontains=search) |
            Q(email__icontains=search)
        )
    
    # 专业过滤
    if major:
        query = query.filter(major=major)
    
    # 层级过滤
    if level:
        query = query.filter(level=level)
    
    # 分页
    total = await query.count()
    offset = (page - 1) * size
    judges = await query.offset(offset).limit(size).order_by("-created_at")
    
    data = [
        JudgeResponse(
            id=judge.id,
            name=judge.name,
            major=judge.major,
            level=judge.level,
            age=judge.age,
            phone=judge.phone,
            email=judge.email,
            work_unit=judge.work_unit,
            created_at=judge.created_at.isoformat()
        )
        for judge in judges
    ]
    
    return JudgeListResponse(total=total, data=data)

@router.post("/", response_model=JudgeResponse)
async def create_judge(judge_data: JudgeCreate):
    """创建评委"""
    judge = await Judge.create(**judge_data.dict())
    return JudgeResponse(
        id=judge.id,
        name=judge.name,
        major=judge.major,
        level=judge.level,
        age=judge.age,
        phone=judge.phone,
        email=judge.email,
        work_unit=judge.work_unit,
        created_at=judge.created_at.isoformat()
    )

@router.get("/{judge_id}", response_model=JudgeResponse)
async def get_judge(judge_id: int):
    """获取单个评委信息"""
    judge = await Judge.get_or_none(id=judge_id)
    if not judge:
        raise HTTPException(status_code=404, detail="评委不存在")
    
    return JudgeResponse(
        id=judge.id,
        name=judge.name,
        major=judge.major,
        level=judge.level,
        age=judge.age,
        phone=judge.phone,
        email=judge.email,
        work_unit=judge.work_unit,
        created_at=judge.created_at.isoformat()
    )

@router.put("/{judge_id}", response_model=JudgeResponse)
async def update_judge(judge_id: int, judge_data: JudgeUpdate):
    """更新评委信息"""
    judge = await Judge.get_or_none(id=judge_id)
    if not judge:
        raise HTTPException(status_code=404, detail="评委不存在")
    
    update_data = {k: v for k, v in judge_data.dict().items() if v is not None}
    await judge.update_from_dict(update_data)
    await judge.save()
    
    return JudgeResponse(
        id=judge.id,
        name=judge.name,
        major=judge.major,
        level=judge.level,
        age=judge.age,
        phone=judge.phone,
        email=judge.email,
        work_unit=judge.work_unit,
        created_at=judge.created_at.isoformat()
    )

@router.delete("/{judge_id}")
async def delete_judge(judge_id: int):
    """删除评委"""
    judge = await Judge.get_or_none(id=judge_id)
    if not judge:
        raise HTTPException(status_code=404, detail="评委不存在")
    
    await judge.delete()
    return {"message": "评委删除成功"}

@router.post("/import")
async def import_judges(file: UploadFile = File(...)):
    """批量导入评委"""
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="请上传Excel文件")
    
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
        
        # 验证必要列
        required_columns = ['姓名', '专业', '层级', '年龄']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            raise HTTPException(
                status_code=400, 
                detail=f"缺少必要列: {', '.join(missing_columns)}"
            )
        
        success_count = 0
        error_list = []
        
        for index, row in df.iterrows():
            try:
                # 验证层级值
                valid_levels = ['专家', '二级工程师', '一级工程师', '管理人员']
                
                if row['层级'] not in valid_levels:
                    error_list.append(f"第{index+2}行: 层级值无效")
                    continue
                
                await Judge.create(
                    name=str(row['姓名']),
                    major=str(row['专业']),
                    level=str(row['层级']),
                    age=int(row['年龄']),
                    phone=str(row.get('电话', '')) if pd.notna(row.get('电话')) else None,
                    email=str(row.get('邮箱', '')) if pd.notna(row.get('邮箱')) else None
                )
                success_count += 1
            except Exception as e:
                error_list.append(f"第{index+2}行: {str(e)}")
        
        return {
            "message": f"导入完成，成功{success_count}条",
            "success_count": success_count,
            "error_count": len(error_list),
            "errors": error_list
        }
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"文件处理失败: {str(e)}")

@router.get("/export/excel")
async def export_judges():
    """导出评委数据为Excel"""
    judges = await Judge.all().order_by("created_at")
    
    data = []
    for judge in judges:
        data.append({
            '姓名': judge.name,
            '专业': judge.major,
            '层级': judge.level,
            '年龄': judge.age,
            '电话': judge.phone or '',
            '邮箱': judge.email or '',
            '工作单位': judge.work_unit or '',
            '创建时间': judge.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    df = pd.DataFrame(data)
    
    # 创建Excel文件
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name='评委信息', index=False)
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.read()),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=judges.xlsx"}
    )

@router.get("/statistics")
async def get_statistics():
    """获取评委统计信息"""
    total = await Judge.all().count()
    
    # 按层级统计
    level_stats = {}
    valid_levels = ['专家', '二级工程师', '一级工程师', '管理人员']
    for level in valid_levels:
        count = await Judge.filter(level=level).count()
        level_stats[level] = count
    
    level_distribution = {
        "senior": level_stats.get('专家', 0) + level_stats.get('二级工程师', 0),
        "intermediate": level_stats.get('一级工程师', 0),
        "junior": level_stats.get('管理人员', 0)
    }
    
    # 专业分布统计
    judges = await Judge.all()
    major_distribution = {}
    for judge in judges:
        major = judge.major
        major_distribution[major] = major_distribution.get(major, 0) + 1
    
    return {
        "total_count": total,
        "level_distribution": level_distribution,
        "major_distribution": major_distribution
    }

@router.get("/template/download")
async def download_template():
    """下载导入模板"""
    template_data = [
        {
            '姓名': '张三',
            '专业': '软件工程',
            '层级': '专家',
            '年龄': 45,
            '电话': '13800138000',
            '邮箱': 'zhangsan@example.com'
        }
    ]
    
    df = pd.DataFrame(template_data)
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, sheet_name='评委导入模板', index=False)
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.read()),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=judge_template.xlsx"}
    )