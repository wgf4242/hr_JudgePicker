-- 专业评审评委抽取应用数据库初始化脚本

-- 删除已存在的数据库（如果存在）
DROP DATABASE IF EXISTS judge_picker;

-- 创建数据库
CREATE DATABASE judge_picker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE judge_picker;

-- 创建评委信息表
CREATE TABLE judges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT 'Judge name',
    major VARCHAR(100) NOT NULL COMMENT 'Professional field',
    level VARCHAR(50) NOT NULL COMMENT 'Level',
    age INT NOT NULL COMMENT 'Age',
    phone VARCHAR(20) COMMENT 'Phone number',
    email VARCHAR(100) COMMENT 'Email address',
    work_unit VARCHAR(200) COMMENT 'Work unit',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'Created time',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Updated time'
) COMMENT='Judge information table';

-- 创建筛选规则表
CREATE TABLE rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '规则名称',
    profession_ratios JSON NOT NULL COMMENT '专业比例配置',
    level_ratios JSON NOT NULL COMMENT '层级比例配置',
    age_under_45_ratio DECIMAL(3,2) NOT NULL COMMENT '45岁以下比例',
    is_default BOOLEAN DEFAULT FALSE COMMENT '是否为默认规则',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) COMMENT='筛选规则表';

-- 创建抽取结果表
CREATE TABLE extract_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL COMMENT '结果名称',
    judges_snapshot TEXT NOT NULL COMMENT '评委信息快照',
    rule_snapshot TEXT NOT NULL COMMENT '规则快照',
    statistics JSON COMMENT '统计信息',
    is_hidden BOOLEAN DEFAULT FALSE COMMENT '是否隐藏',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) COMMENT='抽取结果表';

-- 插入初始评委数据
INSERT INTO judges (name, major, level, age, phone, email, work_unit) VALUES
('张三', '计算机科学', '专家', 45, '13800138001', 'zhangsan@example.com', '某大学计算机学院'),
('李四', '软件工程', '二级工程师', 38, '13800138002', 'lisi@example.com', '某科技公司'),
('王五', '网络安全', '一级工程师', 32, '13800138003', 'wangwu@example.com', '某网络公司'),
('赵六', '人工智能', '管理人员', 42, '13800138004', 'zhaoliu@example.com', '某研究院'),
('钱七', '数据科学', '专家', 50, '13800138005', 'qianqi@example.com', '某数据公司');

-- 插入默认筛选规则
INSERT INTO rules (name, profession_ratios, level_ratios, age_under_45_ratio, is_default, is_active) VALUES
('默认规则', 
 JSON_OBJECT(
    '计算机科学', 0.3,
    '软件工程', 0.25,
    '网络安全', 0.2,
    '人工智能', 0.15,
    '数据科学', 0.1
 ),
 JSON_OBJECT(
    '专家', 0.4,
    '二级工程师', 0.3,
    '一级工程师', 0.2,
    '管理人员', 0.1
 ),
 0.60,
 TRUE,
 TRUE
);