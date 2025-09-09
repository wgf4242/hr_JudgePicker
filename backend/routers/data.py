from fastapi import APIRouter, HTTPException, Response, UploadFile, File
from typing import List, Dict, Any
from models import Judge, Rule, ExtractResult
import openpyxl
from openpyxl.styles import Font, Alignment, Border, Side
from io import BytesIO
import random
from decimal import Decimal
from fastapi.responses import StreamingResponse
from datetime import datetime, date
import pandas as pd
from io import BytesIO
from fastapi.responses import Response

router = APIRouter(prefix="/api/data", tags=["数据管理"])

@router.get("/template/judges")
async def download_judges_template():
    """下载评委导入模板"""
    # 创建Excel工作簿
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "评委信息模板"
    
    # 设置标题行
    headers = ["姓名*", "专业*", "层级*", "年龄*", "电话*", "邮箱*", "备注"]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center")
    
    # 添加示例数据
    examples = [
        ["张三", "建筑工程", "高级", 45, "13800138001", "zhangsan@example.com", "示例数据"],
        ["李四", "机械工程", "中级", 38, "13800138002", "lisi@example.com", "示例数据"],
        ["王五", "电气工程", "初级", 32, "13800138003", "wangwu@example.com", "示例数据"]
    ]
    
    for row, example in enumerate(examples, 2):
        for col, value in enumerate(example, 1):
            ws.cell(row=row, column=col, value=value)
    
    # 添加说明
    ws.cell(row=6, column=1, value="说明：")
    ws.cell(row=7, column=1, value="1. 带*号的字段为必填项")
    ws.cell(row=8, column=1, value="2. 层级可选值：初级、中级、高级")
    ws.cell(row=9, column=1, value="3. 年龄必须为数字")
    ws.cell(row=10, column=1, value="4. 请删除示例数据后填入真实数据")
    
    # 调整列宽
    column_widths = [15, 15, 10, 8, 15, 25, 20]
    for i, width in enumerate(column_widths, 1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = width
    
    # 保存到内存
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=评委信息导入模板.xlsx"}
    )

@router.get("/template/rules")
async def download_rules_template():
    """下载筛选规则模板"""
    # 创建Excel工作簿
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "筛选规则模板"
    
    # 设置标题行
    headers = ["规则名称*", "建筑工程比例", "机械工程比例", "电气工程比例", "其他专业比例", 
               "初级比例", "中级比例", "高级比例", "45岁以下比例*", "是否默认"]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center")
    
    # 添加示例数据
    examples = [
        ["标准规则", 0.4, 0.3, 0.2, 0.1, 0.2, 0.5, 0.3, 0.6, "是"],
        ["均衡规则", 0.25, 0.25, 0.25, 0.25, 0.33, 0.34, 0.33, 0.5, "否"]
    ]
    
    for row, example in enumerate(examples, 2):
        for col, value in enumerate(example, 1):
            ws.cell(row=row, column=col, value=value)
    
    # 添加说明
    ws.cell(row=5, column=1, value="说明：")
    ws.cell(row=6, column=1, value="1. 带*号的字段为必填项")
    ws.cell(row=7, column=1, value="2. 所有比例字段值应在0-1之间")
    ws.cell(row=8, column=1, value="3. 专业比例总和应等于1")
    ws.cell(row=9, column=1, value="4. 层级比例总和应等于1")
    ws.cell(row=10, column=1, value="5. 是否默认可填：是/否")
    ws.cell(row=11, column=1, value="6. 请删除示例数据后填入真实数据")
    
    # 调整列宽
    for col in range(1, 11):
        ws.column_dimensions[openpyxl.utils.get_column_letter(col)].width = 15
    
    # 保存到内存
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=筛选规则导入模板.xlsx"}
    )

@router.post("/generate/judges")
async def generate_mock_judges(count: int = 50):
    """生成模拟评委数据"""
    if count <= 0 or count > 200:
        raise HTTPException(status_code=400, detail="生成数量必须在1-200之间")
    
    # 删除现有数据
    await Judge.all().delete()
    
    # 姓名库
    surnames = ["王", "李", "张", "刘", "陈", "杨", "赵", "黄", "周", "吴", "徐", "孙", "胡", "朱", "高", "林", "何", "郭", "马", "罗"]
    given_names = ["伟", "芳", "娜", "秀英", "敏", "静", "丽", "强", "磊", "军", "洋", "勇", "艳", "杰", "娟", "涛", "明", "超", "秀兰", "霞", "平", "刚", "桂英"]
    
    # 专业库
    professions = ["建筑工程", "机械工程", "电气工程", "土木工程", "化学工程", "计算机工程", "环境工程", "材料工程"]
    
    # 层级库
    levels = ['一级工程师', '二级工程师', '专家', '管理人员']
    
    # 生成数据
    judges_data = []
    for i in range(count):
        name = random.choice(surnames) + random.choice(given_names)
        if random.random() < 0.3:  # 30%概率添加第二个字
            name += random.choice(given_names)
        
        profession = random.choice(professions)
        level = random.choice(levels)
        age = random.randint(28, 65)
        
        # 生成手机号
        phone_prefixes = ["130", "131", "132", "133", "134", "135", "136", "137", "138", "139", 
                         "150", "151", "152", "153", "155", "156", "157", "158", "159",
                         "180", "181", "182", "183", "184", "185", "186", "187", "188", "189"]
        phone = random.choice(phone_prefixes) + "".join([str(random.randint(0, 9)) for _ in range(8)])
        
        # 生成邮箱
        email_domains = ["163.com", "126.com", "qq.com", "gmail.com", "sina.com", "sohu.com"]
        email_prefix = "".join(random.choices("abcdefghijklmnopqrstuvwxyz0123456789", k=random.randint(6, 12)))
        email = f"{email_prefix}@{random.choice(email_domains)}"
        
        judges_data.append({
            "name": name,
            "profession": profession,
            "level": level,
            "age": age,
            "phone": phone,
            "email": email
        })
    
    # 批量创建
    created_judges = []
    for data in judges_data:
        judge = await Judge.create(**data)
        created_judges.append(judge)
    
    return {
        "message": f"成功生成{len(created_judges)}位评委数据",
        "count": len(created_judges),
        "statistics": _get_judges_statistics(created_judges)
    }

@router.post("/import/judges")
async def import_judges_from_excel(file: UploadFile = File(...)):
    """从Excel文件导入评委数据"""
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="文件格式不正确，请上传Excel文件")
    
    try:
        # 读取Excel文件
        content = await file.read()
        df = pd.read_excel(BytesIO(content))
        
        # 验证必需的列
        required_columns = ['姓名', '专业', '层级', '年龄', '电话', '邮箱']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            raise HTTPException(
                status_code=400, 
                detail=f"缺少必需的列: {', '.join(missing_columns)}"
            )
        
        # 数据验证和转换
        success_count = 0
        error_rows = []
        
        for index, row in df.iterrows():
            try:
                # 验证必填字段
                if pd.isna(row['姓名']) or pd.isna(row['专业']) or pd.isna(row['层级']) or pd.isna(row['年龄']) or pd.isna(row['电话']) or pd.isna(row['邮箱']):
                    error_rows.append(f"第{index+2}行：存在空值")
                    continue
                
                # 验证层级
                level_map = {'初级': '一级工程师', '中级': '二级工程师', '高级': '专家', '管理人员': '管理人员'}
                if row['层级'] not in level_map:
                    error_rows.append(f"第{index+2}行：层级值无效，应为初级/中级/高级/管理人员")
                    continue
                
                # 验证年龄
                try:
                    age = int(row['年龄'])
                    if age < 18 or age > 80:
                        error_rows.append(f"第{index+2}行：年龄应在18-80之间")
                        continue
                except (ValueError, TypeError):
                    error_rows.append(f"第{index+2}行：年龄必须为数字")
                    continue
                
                # 创建评委记录
                judge_data = {
                    'name': str(row['姓名']).strip(),
                    'profession': str(row['专业']).strip(),
                    'level': level_map[row['层级']],
                    'age': age,
                    'phone': str(row['电话']).strip(),
                    'email': str(row['邮箱']).strip(),
                    'notes': str(row.get('备注', '')).strip() if not pd.isna(row.get('备注')) else ''
                }
                
                await Judge.create(**judge_data)
                success_count += 1
                
            except Exception as e:
                error_rows.append(f"第{index+2}行：{str(e)}")
        
        result = {
            'message': f'导入完成，成功导入{success_count}条记录',
            'success_count': success_count,
            'total_rows': len(df),
            'error_count': len(error_rows)
        }
        
        if error_rows:
            result['errors'] = error_rows[:10]  # 最多显示10个错误
            if len(error_rows) > 10:
                result['errors'].append(f'...还有{len(error_rows)-10}个错误未显示')
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"文件处理失败：{str(e)}")

@router.post("/import/rules")
async def import_rules_from_excel(file: UploadFile = File(...)):
    """从Excel文件导入筛选规则数据"""
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="文件格式不正确，请上传Excel文件")
    
    try:
        # 读取Excel文件
        content = await file.read()
        df = pd.read_excel(BytesIO(content))
        
        # 验证必需的列
        required_columns = ['规则名称', '45岁以下比例']
        missing_columns = [col for col in required_columns if col not in df.columns]
        if missing_columns:
            raise HTTPException(
                status_code=400, 
                detail=f"缺少必需的列: {', '.join(missing_columns)}"
            )
        
        success_count = 0
        error_rows = []
        
        for index, row in df.iterrows():
            try:
                # 验证必填字段
                if pd.isna(row['规则名称']) or pd.isna(row['45岁以下比例']):
                    error_rows.append(f"第{index+2}行：规则名称和45岁以下比例不能为空")
                    continue
                
                # 构建专业比例
                major_ratios = {}
                profession_columns = ['建筑工程比例', '机械工程比例', '电气工程比例', '其他专业比例']
                profession_names = ['建筑工程', '机械工程', '电气工程', '其他']
                
                for col, name in zip(profession_columns, profession_names):
                    if col in df.columns and not pd.isna(row[col]):
                        try:
                            ratio = float(row[col])
                            if 0 <= ratio <= 1:
                                major_ratios[name] = ratio
                        except (ValueError, TypeError):
                            pass
                
                # 构建层级比例
                level_ratios = {}
                level_columns = ['初级比例', '中级比例', '高级比例']
                level_names = ['初级', '中级', '高级']
                
                for col, name in zip(level_columns, level_names):
                    if col in df.columns and not pd.isna(row[col]):
                        try:
                            ratio = float(row[col])
                            if 0 <= ratio <= 1:
                                level_ratios[name] = ratio
                        except (ValueError, TypeError):
                            pass
                
                # 验证45岁以下比例
                try:
                    age_ratio = float(row['45岁以下比例'])
                    if not (0 <= age_ratio <= 1):
                        error_rows.append(f"第{index+2}行：45岁以下比例应在0-1之间")
                        continue
                except (ValueError, TypeError):
                    error_rows.append(f"第{index+2}行：45岁以下比例必须为数字")
                    continue
                
                # 判断是否为默认规则
                is_default = False
                if '是否默认' in df.columns and not pd.isna(row['是否默认']):
                    is_default = str(row['是否默认']).strip() in ['是', 'True', 'true', '1']
                
                # 如果设置为默认规则，先取消其他默认规则
                if is_default:
                    await Rule.filter(is_default=True).update(is_default=False)
                
                # 创建规则记录
                rule_data = {
                    'name': str(row['规则名称']).strip(),
                    'major_ratios': major_ratios,
                    'level_ratios': level_ratios,
                    'age_under_45_ratio': Decimal(str(age_ratio)),
                    'is_default': is_default
                }
                
                await Rule.create(**rule_data)
                success_count += 1
                
            except Exception as e:
                error_rows.append(f"第{index+2}行：{str(e)}")
        
        result = {
            'message': f'导入完成，成功导入{success_count}条规则',
            'success_count': success_count,
            'total_rows': len(df),
            'error_count': len(error_rows)
        }
        
        if error_rows:
            result['errors'] = error_rows[:10]
            if len(error_rows) > 10:
                result['errors'].append(f'...还有{len(error_rows)-10}个错误未显示')
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"文件处理失败：{str(e)}")

@router.get("/export/judges")
async def export_judges_to_excel():
    """导出评委数据到Excel文件"""
    try:
        # 获取所有评委数据
        judges = await Judge.all()
        
        if not judges:
            raise HTTPException(status_code=404, detail="没有评委数据可导出")
        
        # 转换数据格式
        data = []
        for judge in judges:
            data.append({
                '姓名': judge.name,
                '专业': judge.profession,
                '层级': judge.level,
                '年龄': judge.age,
                '电话': judge.phone,
                '邮箱': judge.email,
                '备注': judge.notes or '',
                '创建时间': judge.created_at.strftime('%Y-%m-%d %H:%M:%S') if judge.created_at else ''
            })
        
        # 创建DataFrame
        df = pd.DataFrame(data)
        
        # 创建Excel文件
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='评委数据', index=False)
            
            # 获取工作表并设置列宽
            worksheet = writer.sheets['评委数据']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 50)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        # 生成文件名
        filename = f"评委数据_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return Response(
            content=output.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败：{str(e)}")

@router.get("/export/rules")
async def export_rules_to_excel():
    """导出筛选规则数据到Excel文件"""
    try:
        # 获取所有规则数据
        rules = await Rule.all()
        
        if not rules:
            raise HTTPException(status_code=404, detail="没有规则数据可导出")
        
        # 转换数据格式
        data = []
        for rule in rules:
            row = {
                '规则名称': rule.name,
                '45岁以下比例': float(rule.age_under_45_ratio),
                '是否默认': '是' if rule.is_default else '否',
                '创建时间': rule.created_at.strftime('%Y-%m-%d %H:%M:%S') if rule.created_at else ''
            }
            
            # 添加专业比例
            major_ratios = rule.major_ratios or {}
            row['建筑工程比例'] = major_ratios.get('建筑工程', '')
            row['机械工程比例'] = major_ratios.get('机械工程', '')
            row['电气工程比例'] = major_ratios.get('电气工程', '')
            row['其他专业比例'] = major_ratios.get('其他', '')
            
            # 添加层级比例
            level_ratios = rule.level_ratios or {}
            row['初级比例'] = level_ratios.get('初级', '')
            row['中级比例'] = level_ratios.get('中级', '')
            row['高级比例'] = level_ratios.get('高级', '')
            
            data.append(row)
        
        # 创建DataFrame
        df = pd.DataFrame(data)
        
        # 重新排列列顺序
        column_order = [
            '规则名称', '45岁以下比例', '建筑工程比例', '机械工程比例', 
            '电气工程比例', '其他专业比例', '初级比例', '中级比例', 
            '高级比例', '是否默认', '创建时间'
        ]
        df = df[column_order]
        
        # 创建Excel文件
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='筛选规则', index=False)
            
            # 获取工作表并设置列宽
            worksheet = writer.sheets['筛选规则']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 30)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        # 生成文件名
        filename = f"筛选规则_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return Response(
            content=output.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败：{str(e)}")

@router.get("/export/results")
async def export_results_to_excel():
    """导出抽取结果数据到Excel文件"""
    try:
        # 获取所有抽取结果数据
        results = await ExtractionResult.all().prefetch_related('rule')
        
        if not results:
            raise HTTPException(status_code=404, detail="没有抽取结果数据可导出")
        
        # 转换数据格式
        data = []
        for result in results:
            # 解析抽取的评委数据
            extracted_judges = result.extracted_judges or []
            judge_names = [judge.get('name', '') for judge in extracted_judges]
            
            data.append({
                '抽取批次': result.batch_name or '',
                '使用规则': result.rule.name if result.rule else '',
                '抽取数量': result.extracted_count,
                '抽取评委': '、'.join(judge_names),
                '抽取时间': result.created_at.strftime('%Y-%m-%d %H:%M:%S') if result.created_at else '',
                '备注': result.notes or ''
            })
        
        # 创建DataFrame
        df = pd.DataFrame(data)
        
        # 创建Excel文件
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='抽取结果', index=False)
            
            # 获取工作表并设置列宽
            worksheet = writer.sheets['抽取结果']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 50)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        output.seek(0)
        
        # 生成文件名
        filename = f"抽取结果_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        
        return Response(
            content=output.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"导出失败：{str(e)}")

@router.post("/generate/rules")
async def generate_mock_rules():
    """生成模拟筛选规则数据"""
    # 删除现有规则
    await Rule.all().delete()
    
    rules_data = [
        {
            "name": "标准评审规则",
            "major_ratios": {
                "建筑工程": 0.4,
                "机械工程": 0.3,
                "电气工程": 0.2,
                "其他": 0.1
            },
            "level_ratios": {
                "初级": 0.2,
                "中级": 0.5,
                "高级": 0.3
            },
            "age_under_45_ratio": Decimal("0.6"),
            "is_default": True
        },
        {
            "name": "均衡分配规则",
            "major_ratios": {
                "建筑工程": 0.25,
                "机械工程": 0.25,
                "电气工程": 0.25,
                "其他": 0.25
            },
            "level_ratios": {
                "一级工程师": 0.25,
                "二级工程师": 0.25,
                "专家": 0.25,
                "管理人员": 0.25
            },
            "age_under_45_ratio": Decimal("0.5"),
            "is_default": False
        },
        {
            "name": "高级专家优先",
            "major_ratios": {
                "建筑工程": 0.35,
                "机械工程": 0.35,
                "电气工程": 0.2,
                "其他": 0.1
            },
            "level_ratios": {
                "一级工程师": 0.1,
                "二级工程师": 0.4,
                "专家": 0.4,
                "管理人员": 0.1
            },
            "age_under_45_ratio": Decimal("0.4"),
            "is_default": False
        },
        {
            "name": "年轻化规则",
            "major_ratios": {
                "建筑工程": 0.3,
                "机械工程": 0.3,
                "电气工程": 0.25,
                "其他": 0.15
            },
            "level_ratios": {
                "一级工程师": 0.4,
                "二级工程师": 0.3,
                "专家": 0.2,
                "管理人员": 0.1
            },
            "age_under_45_ratio": Decimal("0.8"),
            "is_default": False
        }
    ]
    
    created_rules = []
    for data in rules_data:
        rule = await Rule.create(**data)
        created_rules.append(rule)
    
    return {
        "message": f"成功生成{len(created_rules)}条筛选规则",
        "count": len(created_rules),
        "rules": [
            {
                "id": rule.id,
                "name": rule.name,
                "is_default": rule.is_default
            }
            for rule in created_rules
        ]
    }

@router.delete("/clear/all")
async def clear_all_data():
    """清空所有数据"""
    # 删除抽取结果
    extract_count = await ExtractResult.all().delete()
    
    # 删除筛选规则
    rule_count = await Rule.all().delete()
    
    # 删除评委
    judge_count = await Judge.all().delete()
    
    return {
        "message": "所有数据已清空",
        "deleted": {
            "judges": judge_count,
            "rules": rule_count,
            "extract_results": extract_count
        }
    }

@router.delete("/clear/judges")
async def clear_judges_data():
    """清空评委数据"""
    count = await Judge.all().delete()
    return {
        "message": f"已清空{count}位评委数据",
        "deleted_count": count
    }

@router.delete("/clear/rules")
async def clear_rules_data():
    """清空筛选规则数据"""
    count = await Rule.all().delete()
    return {
        "message": f"已清空{count}条筛选规则",
        "deleted_count": count
    }

@router.delete("/clear/results")
async def clear_results_data():
    """清空抽取结果数据"""
    count = await ExtractResult.all().delete()
    return {
        "message": f"已清空{count}条抽取结果",
        "deleted_count": count
    }

@router.get("/statistics")
async def get_data_statistics():
    """获取数据统计信息"""
    # 评委统计
    total_judges = await Judge.all().count()
    active_judges = await Judge.filter(is_active=True).count()
    
    judges_by_profession = {}
    judges_by_level = {}
    
    if total_judges > 0:
        all_judges = await Judge.all()
        
        for judge in all_judges:
            # 专业统计
            profession = judge.profession
            judges_by_profession[profession] = judges_by_profession.get(profession, 0) + 1
            
            # 层级统计
            level = judge.level
            judges_by_level[level] = judges_by_level.get(level, 0) + 1
    
    # 规则统计
    total_rules = await Rule.all().count()
    active_rules = await Rule.filter(is_active=True).count()
    default_rule = await Rule.get_or_none(is_default=True)
    
    # 抽取结果统计
    total_results = await ExtractResult.all().count()
    
    return {
        "judges": {
            "total": total_judges,
            "active": active_judges,
            "by_profession": judges_by_profession,
            "by_level": judges_by_level
        },
        "rules": {
            "total": total_rules,
            "active": active_rules,
            "default_rule_name": default_rule.name if default_rule else None
        },
        "extract_results": {
            "total": total_results
        }
    }

def _get_judges_statistics(judges: List[Judge]) -> Dict[str, Any]:
    """获取评委统计信息"""
    if not judges:
        return {}
    
    total = len(judges)
    
    # 专业统计
    profession_stats = {}
    for judge in judges:
        profession = judge.profession
        profession_stats[profession] = profession_stats.get(profession, 0) + 1
    
    # 层级统计
    level_stats = {}
    for judge in judges:
        level = judge.level
        level_stats[level] = level_stats.get(level, 0) + 1
    
    # 年龄统计
    ages = [judge.age for judge in judges]
    under_45_count = len([age for age in ages if age < 45])
    
    return {
        "total": total,
        "profession_distribution": profession_stats,
        "level_distribution": level_stats,
        "age_statistics": {
            "under_45": under_45_count,
            "over_45": total - under_45_count,
            "average_age": round(sum(ages) / len(ages), 1),
            "min_age": min(ages),
            "max_age": max(ages)
        }
    }