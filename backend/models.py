from tortoise.models import Model
from tortoise import fields

class Judge(Model):
    """评委模型"""
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100, description="评委姓名")
    major = fields.CharField(max_length=100, description="专业领域")
    level = fields.CharField(max_length=50, description="层级")
    age = fields.IntField(description="年龄")
    phone = fields.CharField(max_length=20, null=True, description="联系电话")
    email = fields.CharField(max_length=100, null=True, description="邮箱地址")
    work_unit = fields.CharField(max_length=200, null=True, description="工作单位")
    created_at = fields.DatetimeField(auto_now_add=True, description="创建时间")
    updated_at = fields.DatetimeField(auto_now=True, description="更新时间")

    class Meta:
        table = "judges"
        table_description = "评委信息表"

class Rule(Model):
    """筛选规则模型"""
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100, description="规则名称")
    description = fields.CharField(max_length=500, null=True, description="规则描述")
    major_ratios = fields.JSONField(description="专业比例配置")
    level_ratios = fields.JSONField(description="层级比例配置")
    age_under_45_ratio = fields.DecimalField(max_digits=3, decimal_places=2, description="45岁以下比例")
    total_count = fields.IntField(description="抽取总数")
    is_default = fields.BooleanField(default=False, description="是否为默认规则")
    is_active = fields.BooleanField(default=True, description="是否启用")
    created_at = fields.DatetimeField(auto_now_add=True, description="创建时间")
    updated_at = fields.DatetimeField(auto_now=True, description="更新时间")

    class Meta:
        table = "rules"
        table_description = "筛选规则表"

class ExtractResult(Model):
    """抽取结果模型"""
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=200, description="结果名称")
    judges_snapshot = fields.TextField(description="评委信息快照")
    rule_snapshot = fields.TextField(description="规则快照")
    statistics = fields.JSONField(null=True, description="统计信息")
    is_hidden = fields.BooleanField(default=False, description="是否隐藏")
    created_at = fields.DatetimeField(auto_now_add=True, description="创建时间")
    updated_at = fields.DatetimeField(auto_now=True, description="更新时间")

    class Meta:
        table = "extract_results"
        table_description = "抽取结果表"