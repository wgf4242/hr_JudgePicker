from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from models import Judge, Rule, ExtractResult
import random
import json
from datetime import datetime
from decimal import Decimal

router = APIRouter(prefix="/api/extract", tags=["评委抽取"])

class ExtractRequest(BaseModel):
    rule_id: int
    total_count: int
    note: Optional[str] = None

class ReplaceJudgeRequest(BaseModel):
    extract_id: int
    old_judge_id: int
    new_judge_id: int
    reason: Optional[str] = None

class ExtractResultResponse(BaseModel):
    id: int
    rule_name: str
    total_count: int
    judges: List[Dict[str, Any]]
    statistics: Dict[str, Any]
    note: Optional[str]
    created_at: str
    updated_at: str

class JudgeInfo(BaseModel):
    id: int
    name: str
    profession: str
    level: str
    age: int
    phone: str
    email: str
    is_replacement: bool = False
    replacement_reason: Optional[str] = None

class SaveExtractRequest(BaseModel):
    name: str
    judges: List[JudgeInfo]
    rule_id: int

@router.post("/execute", response_model=ExtractResultResponse)
async def execute_extract(request: ExtractRequest):
    """执行评委抽取"""
    # 获取筛选规则
    rule = await Rule.get_or_none(id=request.rule_id, is_active=True)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在或未启用")
    
    # 获取所有可用评委
    judges = await Judge.all()
    if len(judges) < request.total_count:
        raise HTTPException(status_code=400, detail=f"可用评委数量不足，当前仅有{len(judges)}位评委")
    
    # 按规则进行抽取
    selected_judges = await _extract_judges_by_rule(judges, rule, request.total_count)
    
    # 生成统计信息
    statistics = _generate_statistics(selected_judges, rule)
    
    # 保存抽取结果
    judges_data = [
        {
            "id": judge.id,
            "name": judge.name,
            "profession": judge.major,
            "level": judge.level,
            "age": judge.age,
            "phone": judge.phone,
            "email": judge.email,
            "is_replacement": False,
            "replacement_reason": None
        }
        for judge in selected_judges
    ]
    
    extract_result = await ExtractResult.create(
        name=f"抽取结果-{rule.name}-{datetime.now().strftime('%Y%m%d%H%M%S')}",
        judges_snapshot=json.dumps(judges_data, ensure_ascii=False),
        rule_snapshot=json.dumps({"name": rule.name, "id": rule.id}, ensure_ascii=False),
        statistics=statistics,
        note=request.note
    )
    
    return ExtractResultResponse(
        id=extract_result.id,
        rule_name=rule.name,
        total_count=request.total_count,
        judges=judges_data,
        statistics=statistics,
        note=request.note,
        created_at=extract_result.created_at.isoformat(),
        updated_at=extract_result.updated_at.isoformat()
    )

@router.post("/replace", response_model=ExtractResultResponse)
async def replace_judge(request: ReplaceJudgeRequest):
    """手动替换评委"""
    # 获取抽取结果
    extract_result = await ExtractResult.get_or_none(id=request.extract_id)
    if not extract_result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    # 获取新评委信息
    new_judge = await Judge.get_or_none(id=request.new_judge_id)
    if not new_judge:
        raise HTTPException(status_code=404, detail="新评委不存在")
    
    # 解析当前评委列表
    judges_data = json.loads(extract_result.judges_snapshot)
    
    # 查找要替换的评委
    old_judge_index = None
    for i, judge in enumerate(judges_data):
        if judge["id"] == request.old_judge_id:
            old_judge_index = i
            break
    
    if old_judge_index is None:
        raise HTTPException(status_code=404, detail="要替换的评委不在抽取结果中")
    
    # 检查新评委是否已在列表中
    for judge in judges_data:
        if judge["id"] == request.new_judge_id:
            raise HTTPException(status_code=400, detail="新评委已在抽取结果中")
    
    # 执行替换
    judges_data[old_judge_index] = {
        "id": new_judge.id,
        "name": new_judge.name,
        "profession": new_judge.major,
        "level": new_judge.level,
        "age": new_judge.age,
        "phone": new_judge.phone,
        "email": new_judge.email,
        "is_replacement": True,
        "replacement_reason": request.reason
    }
    
    # 重新计算统计信息
    statistics = _generate_statistics_from_data(judges_data)
    
    # 更新抽取结果
    extract_result.judges_snapshot = json.dumps(judges_data, ensure_ascii=False)
    extract_result.statistics = statistics
    extract_result.updated_at = datetime.now()
    await extract_result.save()
    
    # 从rule_snapshot中获取规则名称
    rule_data = json.loads(extract_result.rule_snapshot)
    
    return ExtractResultResponse(
        id=extract_result.id,
        rule_name=rule_data["name"],
        total_count=len(judges_data),
        judges=judges_data,
        statistics=statistics,
        note=None,
        created_at=extract_result.created_at.isoformat(),
        updated_at=extract_result.updated_at.isoformat()
    )

@router.get("/preview")
async def preview_extract(rule_id: int, total_count: int):
    """预览抽取结果（不保存）"""
    # 获取筛选规则
    rule = await Rule.get_or_none(id=rule_id, is_active=True)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在或未启用")
    
    # 获取所有可用评委
    judges = await Judge.all()
    if len(judges) < total_count:
        raise HTTPException(status_code=400, detail=f"可用评委数量不足，当前仅有{len(judges)}位评委")
    
    # 按规则进行抽取
    selected_judges = await _extract_judges_by_rule(judges, rule, total_count)
    
    # 生成统计信息
    statistics = _generate_statistics(selected_judges, rule)
    
    judges_data = [
        {"id": judge.id,
            "name": judge.name,
            "profession": judge.major,
            "level": judge.level,
            "age": judge.age,
            "phone": judge.phone,
            "email": judge.email
        }
        for judge in selected_judges
    ]
    
    return {
        "judges": judges_data,
        "statistics": statistics,
        "rule_name": rule.name
    }

@router.post("/save", response_model=ExtractResultResponse)
async def save_extract(request: SaveExtractRequest):
    """保存抽取结果"""
    # 获取筛选规则
    rule = await Rule.get_or_none(id=request.rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在")
    
    # 验证评委是否存在
    judge_ids = [judge.id for judge in request.judges]
    existing_judges = await Judge.filter(id__in=judge_ids).all()
    if len(existing_judges) != len(judge_ids):
        raise HTTPException(status_code=400, detail="部分评委不存在")
    
    # 准备评委数据
    judges_data = [
        {
            "id": judge.id,
            "name": judge.name,
            "profession": judge.profession,
            "level": judge.level,
            "age": judge.age,
            "phone": judge.phone,
            "email": judge.email,
            "is_replacement": judge.is_replacement,
            "replacement_reason": judge.replacement_reason
        }
        for judge in request.judges
    ]
    
    # 生成统计信息
    statistics = _generate_statistics_from_data(judges_data)
    
    # 保存抽取结果
    extract_result = await ExtractResult.create(
        name=request.name,
        judges_snapshot=json.dumps(judges_data, ensure_ascii=False),
        rule_snapshot=json.dumps({"name": rule.name, "id": rule.id}, ensure_ascii=False),
        statistics=statistics
    )
    
    return ExtractResultResponse(
        id=extract_result.id,
        rule_name=rule.name,
        total_count=len(judges_data),
        judges=judges_data,
        statistics=statistics,
        note=None,
        created_at=extract_result.created_at.isoformat(),
        updated_at=extract_result.updated_at.isoformat()
    )

@router.get("/available-judges")
async def get_available_judges(extract_id: int):
    """获取可用于替换的评委列表"""
    # 获取抽取结果
    extract_result = await ExtractResult.get_or_none(id=extract_id)
    if not extract_result:
        raise HTTPException(status_code=404, detail="抽取结果不存在")
    
    # 解析当前评委列表
    judges_data = json.loads(extract_result.judges_snapshot)
    current_judge_ids = {judge["id"] for judge in judges_data}
    
    # 获取所有可用评委，排除已选中的
    available_judges = await Judge.exclude(id__in=current_judge_ids).all()
    
    return [
        {
            "id": judge.id,
            "name": judge.name,
            "profession": judge.major,
            "level": judge.level,
            "age": judge.age,
            "phone": judge.phone,
            "email": judge.email
        }
        for judge in available_judges
    ]

async def _extract_judges_by_rule(judges: List[Judge], rule: Rule, total_count: int) -> List[Judge]:
    """按规则抽取评委"""
    selected_judges = []
    remaining_judges = judges.copy()
    
    # 按专业比例抽取
    for profession, ratio in rule.major_ratios.items():
        profession_count = max(1, int(total_count * ratio))
        profession_judges = [j for j in remaining_judges if j.major == profession]
        
        if len(profession_judges) < profession_count:
            # 如果该专业评委不足，全部选中
            selected_count = len(profession_judges)
        else:
            selected_count = profession_count
        
        # 在该专业内按层级比例抽取
        profession_selected = await _extract_by_level_ratio(
            profession_judges, rule.level_ratios, selected_count
        )
        
        selected_judges.extend(profession_selected)
        # 从剩余列表中移除已选中的
        for judge in profession_selected:
            remaining_judges.remove(judge)
    
    # 如果还没达到总数，随机补充
    if len(selected_judges) < total_count:
        additional_count = total_count - len(selected_judges)
        additional_judges = random.sample(
            remaining_judges, 
            min(additional_count, len(remaining_judges))
        )
        selected_judges.extend(additional_judges)
    
    # 应用年龄比例约束
    selected_judges = await _apply_age_ratio(selected_judges, rule.age_under_45_ratio)
    
    return selected_judges[:total_count]

async def _extract_by_level_ratio(judges: List[Judge], level_ratios: Dict[str, float], count: int) -> List[Judge]:
    """按层级比例抽取"""
    selected = []
    
    for level_str, ratio in level_ratios.items():
        level_count = max(1, int(count * ratio))
        level_judges = [j for j in judges if j.level == level_str]
        
        if level_judges:
            selected_count = min(level_count, len(level_judges))
            level_selected = random.sample(level_judges, selected_count)
            selected.extend(level_selected)
            
            # 从候选列表中移除已选中的
            for judge in level_selected:
                judges.remove(judge)
    
    # 如果还没达到数量，随机补充
    if len(selected) < count and judges:
        additional_count = min(count - len(selected), len(judges))
        additional = random.sample(judges, additional_count)
        selected.extend(additional)
    
    return selected

async def _apply_age_ratio(judges: List[Judge], age_under_45_ratio: Decimal) -> List[Judge]:
    """应用年龄比例约束"""
    if not judges:
        return judges
    
    target_under_45_count = int(len(judges) * float(age_under_45_ratio))
    under_45_judges = [j for j in judges if j.age < 45]
    over_45_judges = [j for j in judges if j.age >= 45]
    
    # 如果45岁以下评委数量正好符合比例，直接返回
    current_under_45_count = len([j for j in judges if j.age < 45])
    if current_under_45_count == target_under_45_count:
        return judges
    
    # 需要调整
    result = []
    
    # 先选择需要的45岁以下评委
    if len(under_45_judges) >= target_under_45_count:
        result.extend(random.sample(under_45_judges, target_under_45_count))
    else:
        result.extend(under_45_judges)
    
    # 再选择45岁以上评委
    remaining_count = len(judges) - len(result)
    if remaining_count > 0 and over_45_judges:
        over_45_selected = random.sample(
            over_45_judges, 
            min(remaining_count, len(over_45_judges))
        )
        result.extend(over_45_selected)
    
    return result

def _generate_statistics(judges: List[Judge], rule: Rule) -> Dict[str, Any]:
    """生成统计信息"""
    if not judges:
        return {}
    
    total = len(judges)
    
    # 专业统计
    profession_stats = {}
    for judge in judges:
        profession_stats[judge.major] = profession_stats.get(judge.major, 0) + 1
    
    profession_ratios = {k: round(v / total, 3) for k, v in profession_stats.items()}
    
    # 层级统计
    level_stats = {}
    for judge in judges:
        level_str = judge.level
        level_stats[level_str] = level_stats.get(level_str, 0) + 1
    
    level_ratios = {k: round(v / total, 3) for k, v in level_stats.items()}
    
    # 年龄统计
    under_45_count = len([j for j in judges if j.age < 45])
    age_under_45_ratio = round(under_45_count / total, 3)
    
    return {
        "total_count": total,
        "profession_stats": profession_stats,
        "profession_ratios": profession_ratios,
        "level_stats": level_stats,
        "level_ratios": level_ratios,
        "age_under_45_count": under_45_count,
        "age_under_45_ratio": age_under_45_ratio,
        "target_major_ratios": rule.major_ratios,
        "target_level_ratios": rule.level_ratios,
        "target_age_under_45_ratio": float(rule.age_under_45_ratio)
    }

def _generate_statistics_from_data(judges_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """从评委数据生成统计信息"""
    if not judges_data:
        return {}
    
    total = len(judges_data)
    
    # 专业统计
    profession_stats = {}
    for judge in judges_data:
        profession = judge["profession"]
        profession_stats[profession] = profession_stats.get(profession, 0) + 1
    
    profession_ratios = {k: round(v / total, 3) for k, v in profession_stats.items()}
    
    # 层级统计
    level_stats = {}
    for judge in judges_data:
        level = judge["level"]
        level_stats[level] = level_stats.get(level, 0) + 1
    
    level_ratios = {k: round(v / total, 3) for k, v in level_stats.items()}
    
    # 年龄统计
    under_45_count = len([j for j in judges_data if j["age"] < 45])
    age_under_45_ratio = round(under_45_count / total, 3)
    
    return {
        "total_count": total,
        "profession_stats": profession_stats,
        "profession_ratios": profession_ratios,
        "level_stats": level_stats,
        "level_ratios": level_ratios,
        "age_under_45_count": under_45_count,
        "age_under_45_ratio": age_under_45_ratio
    }