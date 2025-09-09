from fastapi import APIRouter, HTTPException, Response
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from models import ExtractResult
import json
from datetime import datetime
import openpyxl
from openpyxl.styles import Font, Alignment, Border, Side
from io import BytesIO

router = APIRouter(prefix="/api/results", tags=["抽取结果管理"])

class ExtractResultListResponse(BaseModel):
    id: int
    name: str
    rule_name: str
    judge_count: int
    description: Optional[str]
    created_at: str
    updated_at: str

class ExtractResultDetailResponse(BaseModel):
    id: int
    name: str
    rule_name: str
    judge_count: int
    judges: List[Dict[str, Any]]
    statistics: Dict[str, Any]
    description: Optional[str]
    created_at: str
    updated_at: str

class UpdateResultRequest(BaseModel):
    note: Optional[str] = None

@router.get("/", response_model=List[ExtractResultListResponse])
async def get_extract_results(
    page: int = 1,
    page_size: int = 20,
    rule_name: Optional[str] = None
):
    """获取抽取结果列表"""
    query = ExtractResult.all()
    
    # 注意：由于rule_name字段已移除，这里暂时跳过过滤
    # if rule_name:
    #     query = query.filter(rule_name__icontains=rule_name)
    
    # 计算偏移量
    offset = (page - 1) * page_size
    
    results = await query.order_by("-created_at").offset(offset).limit(page_size)
    
    response_list = []
    for result in results:
        rule_data = json.loads(result.rule_snapshot)
        judges_data = json.loads(result.judges_snapshot)
        response_list.append(ExtractResultListResponse(
            id=result.id,
            name=result.name,
            rule_name=rule_data["name"],
            judge_count=len(judges_data),
            description=None,  # ExtractResult模型中没有description字段
            created_at=result.created_at.isoformat(),
            updated_at=result.updated_at.isoformat()
        ))
    return response_list

@router.get("/count")
async def get_results_count(rule_name: Optional[str] = None):
    """获取抽取结果总数"""
    query = ExtractResult.all()
    
    if rule_name:
        query = query.filter(rule_name__icontains=rule_name)
    
    count = await query.count()
    return {"count": count}

@router.get("/{result_id}", response_model=ExtractResultDetailResponse)
async def get_extract_result(result_id: int):
    """获取抽取结果详情"""
    result = await ExtractResult.get_or_none(id=result_id)
    if not result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    judges_data = json.loads(result.judges_snapshot)
    rule_data = json.loads(result.rule_snapshot)
    
    return ExtractResultDetailResponse(
        id=result.id,
        name=result.name,
        rule_name=rule_data["name"],
        judge_count=len(judges_data),
        judges=judges_data,
        statistics=result.statistics,
        description=None,  # ExtractResult模型中没有description字段
        created_at=result.created_at.isoformat(),
        updated_at=result.updated_at.isoformat()
    )

@router.put("/{result_id}", response_model=ExtractResultDetailResponse)
async def update_extract_result(result_id: int, request: UpdateResultRequest):
    """更新抽取结果"""
    result = await ExtractResult.get_or_none(id=result_id)
    if not result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    # ExtractResult模型中没有note字段，暂时跳过note更新
    # if request.note is not None:
    #     result.note = request.note
    #     result.updated_at = datetime.now()
    #     await result.save()
    
    judges_data = json.loads(result.judges_snapshot)
    rule_data = json.loads(result.rule_snapshot)
    
    return ExtractResultDetailResponse(
        id=result.id,
        name=result.name,
        rule_name=rule_data["name"],
        judge_count=len(judges_data),
        judges=judges_data,
        statistics=result.statistics,
        description=None,  # ExtractResult模型中没有description字段
        created_at=result.created_at.isoformat(),
        updated_at=result.updated_at.isoformat()
    )

@router.delete("/{result_id}")
async def delete_extract_result(result_id: int):
    """删除抽取结果"""
    result = await ExtractResult.get_or_none(id=result_id)
    if not result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    await result.delete()
    return {"message": "抽取结果删除成功"}

@router.get("/{result_id}/export")
async def export_result_to_excel(result_id: int):
    """导出抽取结果为Excel"""
    result = await ExtractResult.get_or_none(id=result_id)
    if not result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    judges_data = json.loads(result.judges_snapshot)
    rule_data = json.loads(result.rule_snapshot)
    statistics_data = result.statistics
    
    # 创建Excel工作簿
    wb = openpyxl.Workbook()
    
    # 创建评委列表工作表
    ws_judges = wb.active
    ws_judges.title = "评委列表"
    
    # 设置标题行
    headers = ["序号", "姓名", "专业", "层级", "年龄", "电话", "邮箱", "是否替换", "替换原因"]
    for col, header in enumerate(headers, 1):
        cell = ws_judges.cell(row=1, column=col, value=header)
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center")
    
    # 填充数据
    for row, judge in enumerate(judges_data, 2):
        ws_judges.cell(row=row, column=1, value=row-1)
        ws_judges.cell(row=row, column=2, value=judge["name"])
        ws_judges.cell(row=row, column=3, value=judge["profession"])
        ws_judges.cell(row=row, column=4, value=judge["level"])
        ws_judges.cell(row=row, column=5, value=judge["age"])
        ws_judges.cell(row=row, column=6, value=judge["phone"])
        ws_judges.cell(row=row, column=7, value=judge["email"])
        ws_judges.cell(row=row, column=8, value="是" if judge.get("is_replacement") else "否")
        ws_judges.cell(row=row, column=9, value=judge.get("replacement_reason", ""))
    
    # 创建统计信息工作表
    ws_stats = wb.create_sheet("统计信息")
    
    # 基本信息
    ws_stats.cell(row=1, column=1, value="抽取规则").font = Font(bold=True)
    ws_stats.cell(row=1, column=2, value=rule_data["name"])
    ws_stats.cell(row=2, column=1, value="总人数").font = Font(bold=True)
    ws_stats.cell(row=2, column=2, value=len(judges_data))
    ws_stats.cell(row=3, column=1, value="抽取时间").font = Font(bold=True)
    ws_stats.cell(row=3, column=2, value=result.created_at.strftime("%Y-%m-%d %H:%M:%S"))
    
    # 专业分布
    row_start = 5
    ws_stats.cell(row=row_start, column=1, value="专业分布").font = Font(bold=True)
    ws_stats.cell(row=row_start+1, column=1, value="专业")
    ws_stats.cell(row=row_start+1, column=2, value="人数")
    ws_stats.cell(row=row_start+1, column=3, value="比例")
    
    profession_stats = statistics_data.get("profession_stats", {})
    major_ratios = statistics_data.get("major_ratios", {})
    
    for i, (profession, count) in enumerate(profession_stats.items()):
        row = row_start + 2 + i
        ws_stats.cell(row=row, column=1, value=profession)
        ws_stats.cell(row=row, column=2, value=count)
        ws_stats.cell(row=row, column=3, value=f"{major_ratios.get(profession, 0):.1%}")
    
    # 层级分布
    level_row_start = row_start + 2 + len(profession_stats) + 2
    ws_stats.cell(row=level_row_start, column=1, value="层级分布").font = Font(bold=True)
    ws_stats.cell(row=level_row_start+1, column=1, value="层级")
    ws_stats.cell(row=level_row_start+1, column=2, value="人数")
    ws_stats.cell(row=level_row_start+1, column=3, value="比例")
    
    level_stats = statistics_data.get("level_stats", {})
    level_ratios = statistics_data.get("level_ratios", {})
    
    for i, (level, count) in enumerate(level_stats.items()):
        row = level_row_start + 2 + i
        ws_stats.cell(row=row, column=1, value=level)
        ws_stats.cell(row=row, column=2, value=count)
        ws_stats.cell(row=row, column=3, value=f"{level_ratios.get(level, 0):.1%}")
    
    # 年龄分布
    age_row_start = level_row_start + 2 + len(level_stats) + 2
    ws_stats.cell(row=age_row_start, column=1, value="年龄分布").font = Font(bold=True)
    ws_stats.cell(row=age_row_start+1, column=1, value="45岁以下人数")
    ws_stats.cell(row=age_row_start+1, column=2, value=statistics_data.get("age_under_45_count", 0))
    ws_stats.cell(row=age_row_start+2, column=1, value="45岁以下比例")
    ws_stats.cell(row=age_row_start+2, column=2, value=f"{statistics_data.get('age_under_45_ratio', 0):.1%}")
    
    # 调整列宽
    for ws in [ws_judges, ws_stats]:
        for column in ws.columns:
            max_length = 0
            column_letter = column[0].column_letter
            for cell in column:
                try:
                    if len(str(cell.value)) > max_length:
                        max_length = len(str(cell.value))
                except:
                    pass
            adjusted_width = min(max_length + 2, 50)
            ws.column_dimensions[column_letter].width = adjusted_width
    
    # 保存到内存
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    # 生成文件名
    filename = f"抽取结果_{rule_data['name']}_{result.created_at.strftime('%Y%m%d_%H%M%S')}.xlsx"
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/{result_id}/text")
async def get_result_text_snapshot(result_id: int):
    """获取抽取结果的文本快照"""
    result = await ExtractResult.get_or_none(id=result_id)
    if not result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    judges_data = json.loads(result.judges_snapshot)
    rule_data = json.loads(result.rule_snapshot)
    statistics_data = result.statistics
    
    # 生成文本快照
    text_lines = []
    text_lines.append(f"评委抽取结果")
    text_lines.append(f"="*50)
    text_lines.append(f"抽取规则：{rule_data['name']}")
    text_lines.append(f"总人数：{len(judges_data)}")
    text_lines.append(f"抽取时间：{result.created_at.strftime('%Y-%m-%d %H:%M:%S')}")
    # ExtractResult模型中没有note字段
    # if result.note:
    #     text_lines.append(f"备注：{result.note}")
    text_lines.append("")
    
    # 评委列表
    text_lines.append("评委列表：")
    text_lines.append("-"*50)
    for i, judge in enumerate(judges_data, 1):
        replacement_info = ""
        if judge.get("is_replacement"):
            replacement_info = f" [替换：{judge.get('replacement_reason', '无原因')}]"
        
        text_lines.append(
            f"{i:2d}. {judge['name']} | {judge['profession']} | {judge['level']} | "
            f"{judge['age']}岁 | {judge['phone']} | {judge['email']}{replacement_info}"
        )
    
    text_lines.append("")
    
    # 统计信息
    text_lines.append("统计信息：")
    text_lines.append("-"*50)
    
    # 专业分布
    text_lines.append("专业分布：")
    profession_stats = statistics_data.get("profession_stats", {})
    major_ratios = statistics_data.get("major_ratios", {})
    for profession, count in profession_stats.items():
        ratio = major_ratios.get(profession, 0)
        text_lines.append(f"  {profession}：{count}人 ({ratio:.1%})")
    
    text_lines.append("")
    
    # 层级分布
    text_lines.append("层级分布：")
    level_stats = statistics_data.get("level_stats", {})
    level_ratios = statistics_data.get("level_ratios", {})
    for level, count in level_stats.items():
        ratio = level_ratios.get(level, 0)
        text_lines.append(f"  {level}：{count}人 ({ratio:.1%})")
    
    text_lines.append("")
    
    # 年龄分布
    text_lines.append("年龄分布：")
    under_45_count = statistics_data.get("age_under_45_count", 0)
    under_45_ratio = statistics_data.get("age_under_45_ratio", 0)
    over_45_count = len(judges_data) - under_45_count
    over_45_ratio = 1 - under_45_ratio
    
    text_lines.append(f"  45岁以下：{under_45_count}人 ({under_45_ratio:.1%})")
    text_lines.append(f"  45岁及以上：{over_45_count}人 ({over_45_ratio:.1%})")
    
    text_content = "\n".join(text_lines)
    
    return {
        "text_snapshot": text_content,
        "created_at": result.created_at.isoformat(),
        "updated_at": result.updated_at.isoformat()
    }

@router.post("/batch-delete")
async def batch_delete_results(result_ids: List[int]):
    """批量删除抽取结果"""
    if not result_ids:
        raise HTTPException(status_code=400, detail="请提供要删除的结果ID列表")
    
    deleted_count = await ExtractResult.filter(id__in=result_ids).delete()
    
    return {
        "message": f"成功删除{deleted_count}条抽取结果",
        "deleted_count": deleted_count
    }