from fastapi import APIRouter, HTTPException
from typing import List, Optional, Dict
from pydantic import BaseModel
from models import Rule
from decimal import Decimal

router = APIRouter(prefix="/api/rules", tags=["筛选规则管理"])

class RuleCreate(BaseModel):
    name: str
    description: Optional[str] = None
    total_count: int
    major_ratios: Dict[str, float]
    level_ratios: Dict[str, float]
    age_under_45_ratio: float
    is_default: bool = False

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    total_count: Optional[int] = None
    major_ratios: Optional[Dict[str, float]] = None
    level_ratios: Optional[Dict[str, float]] = None
    age_under_45_ratio: Optional[float] = None
    is_default: Optional[bool] = None
    is_active: Optional[bool] = None

class RuleResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    total_count: int
    major_ratios: Dict[str, float]
    level_ratios: Dict[str, float]
    age_under_45_ratio: float
    is_default: bool
    is_active: bool
    created_at: str
    updated_at: str

@router.get("/", response_model=List[RuleResponse])
async def get_rules():
    """获取筛选规则列表"""
    rules = await Rule.all().order_by("-is_default", "-created_at")
    
    return [
        RuleResponse(
            id=rule.id,
            name=rule.name,
            description=rule.description,
            total_count=rule.total_count,
            major_ratios=rule.major_ratios,
            level_ratios=rule.level_ratios,
            age_under_45_ratio=float(rule.age_under_45_ratio),
            is_default=rule.is_default,
            is_active=rule.is_active,
            created_at=rule.created_at.isoformat(),
            updated_at=rule.updated_at.isoformat()
        )
        for rule in rules
    ]

@router.post("/", response_model=RuleResponse)
async def create_rule(rule_data: RuleCreate):
    """创建筛选规则"""
    # 验证比例总和
    if abs(sum(rule_data.major_ratios.values()) - 1.0) > 0.01:
        raise HTTPException(status_code=400, detail="专业比例总和必须等于1")
    
    if abs(sum(rule_data.level_ratios.values()) - 1.0) > 0.01:
        raise HTTPException(status_code=400, detail="层级比例总和必须等于1")
    
    if not (0 <= rule_data.age_under_45_ratio <= 1):
        raise HTTPException(status_code=400, detail="45岁以下比例必须在0-1之间")
    
    # 如果设置为默认规则，先取消其他默认规则
    if rule_data.is_default:
        await Rule.filter(is_default=True).update(is_default=False)
    
    rule = await Rule.create(
        name=rule_data.name,
        description=rule_data.description,
        total_count=rule_data.total_count,
        major_ratios=rule_data.major_ratios,
        level_ratios=rule_data.level_ratios,
        age_under_45_ratio=Decimal(str(rule_data.age_under_45_ratio)),
        is_default=rule_data.is_default
    )
    
    return RuleResponse(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        total_count=rule.total_count,
        major_ratios=rule.major_ratios,
        level_ratios=rule.level_ratios,
        age_under_45_ratio=float(rule.age_under_45_ratio),
        is_default=rule.is_default,
        is_active=rule.is_active,
        created_at=rule.created_at.isoformat(),
        updated_at=rule.updated_at.isoformat()
    )

@router.get("/{rule_id}", response_model=RuleResponse)
async def get_rule(rule_id: int):
    """获取单个筛选规则"""
    rule = await Rule.get_or_none(id=rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在")
    
    return RuleResponse(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        total_count=rule.total_count,
        major_ratios=rule.major_ratios,
        level_ratios=rule.level_ratios,
        age_under_45_ratio=float(rule.age_under_45_ratio),
        is_default=rule.is_default,
        is_active=rule.is_active,
        created_at=rule.created_at.isoformat(),
        updated_at=rule.updated_at.isoformat()
    )

@router.put("/{rule_id}", response_model=RuleResponse)
async def update_rule(rule_id: int, rule_data: RuleUpdate):
    """更新筛选规则"""
    rule = await Rule.get_or_none(id=rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在")
    
    update_data = {k: v for k, v in rule_data.dict().items() if v is not None}
    
    # 验证比例
    if 'major_ratios' in update_data:
        if abs(sum(update_data['major_ratios'].values()) - 1.0) > 0.01:
            raise HTTPException(status_code=400, detail="专业比例总和必须等于1")
    
    if 'level_ratios' in update_data:
        if abs(sum(update_data['level_ratios'].values()) - 1.0) > 0.01:
            raise HTTPException(status_code=400, detail="层级比例总和必须等于1")
    
    if 'age_under_45_ratio' in update_data:
        if not (0 <= update_data['age_under_45_ratio'] <= 1):
            raise HTTPException(status_code=400, detail="45岁以下比例必须在0-1之间")
        update_data['age_under_45_ratio'] = Decimal(str(update_data['age_under_45_ratio']))
    
    # 如果设置为默认规则，先取消其他默认规则
    if update_data.get('is_default'):
        await Rule.filter(is_default=True).exclude(id=rule_id).update(is_default=False)
    
    await rule.update_from_dict(update_data)
    await rule.save()
    
    return RuleResponse(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        total_count=rule.total_count,
        major_ratios=rule.major_ratios,
        level_ratios=rule.level_ratios,
        age_under_45_ratio=float(rule.age_under_45_ratio),
        is_default=rule.is_default,
        is_active=rule.is_active,
        created_at=rule.created_at.isoformat(),
        updated_at=rule.updated_at.isoformat()
    )

@router.delete("/{rule_id}")
async def delete_rule(rule_id: int):
    """删除筛选规则"""
    rule = await Rule.get_or_none(id=rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在")
    
    if rule.is_default:
        raise HTTPException(status_code=400, detail="不能删除默认规则")
    
    await rule.delete()
    return {"message": "筛选规则删除成功"}

@router.post("/{rule_id}/set-default")
async def set_default_rule(rule_id: int):
    """设置默认规则"""
    rule = await Rule.get_or_none(id=rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="筛选规则不存在")
    
    if not rule.is_active:
        raise HTTPException(status_code=400, detail="不能将未启用的规则设为默认")
    
    # 取消其他默认规则
    await Rule.filter(is_default=True).update(is_default=False)
    
    # 设置当前规则为默认
    rule.is_default = True
    await rule.save()
    
    return {"message": "默认规则设置成功"}

@router.get("/default/get", response_model=RuleResponse)
async def get_default_rule():
    """获取默认规则"""
    rule = await Rule.get_or_none(is_default=True, is_active=True)
    if not rule:
        raise HTTPException(status_code=404, detail="未找到默认规则")
    
    return RuleResponse(
        id=rule.id,
        name=rule.name,
        description=rule.description,
        total_count=rule.total_count,
        major_ratios=rule.major_ratios,
        level_ratios=rule.level_ratios,
        age_under_45_ratio=float(rule.age_under_45_ratio),
        is_default=rule.is_default,
        is_active=rule.is_active,
        created_at=rule.created_at.isoformat(),
        updated_at=rule.updated_at.isoformat()
    )