-- 专业评审评委抽取应用数据库初始化脚本

-- 删除已存在的数据库（如果存在）
DROP DATABASE IF EXISTS judge_picker;

-- 创建数据库
CREATE DATABASE judge_picker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE judge_picker;

-- 创建评委表
CREATE TABLE judges (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '评委姓名',
    major VARCHAR(100) NOT NULL COMMENT '专业领域',
    level VARCHAR(50) NOT NULL COMMENT '层级',
    age INT NOT NULL COMMENT '年龄',
    phone VARCHAR(20) COMMENT '联系电话',
    email VARCHAR(100) COMMENT '邮箱地址',
    work_unit VARCHAR(200) COMMENT '工作单位',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评委信息表';

-- 创建索引
CREATE INDEX idx_judges_major ON judges(major);
CREATE INDEX idx_judges_level ON judges(level);
CREATE INDEX idx_judges_age ON judges(age);

-- 筛选规则表
CREATE TABLE rules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL COMMENT '规则名称',
    description VARCHAR(500) COMMENT '规则描述',
    major_ratios JSON NOT NULL COMMENT '专业比例配置',
    level_ratios JSON NOT NULL COMMENT '层级比例配置',
    age_under_45_ratio DECIMAL(3,2) NOT NULL COMMENT '45岁以下比例',
    total_count INT NOT NULL COMMENT '抽取总数',
    is_default BOOLEAN DEFAULT FALSE COMMENT '是否为默认规则',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否启用',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='筛选规则表';

-- 抽取结果表
CREATE TABLE extract_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL COMMENT '结果名称',
    judges_snapshot TEXT NOT NULL COMMENT '评委信息快照',
    rule_snapshot TEXT NOT NULL COMMENT '规则快照',
    statistics JSON COMMENT '统计信息',
    is_hidden BOOLEAN DEFAULT FALSE COMMENT '是否隐藏',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='抽取结果表';

-- 创建索引
CREATE INDEX idx_extract_results_created_at ON extract_results(created_at DESC);
CREATE INDEX idx_extract_results_is_hidden ON extract_results(is_hidden);

-- 初始化评委数据（丰富的模拟数据）
INSERT INTO judges (name, major, level, age, phone, email, work_unit) VALUES
-- 软件工程专业
('张三', '软件工程', '专家', 45, '13800138001', 'zhangsan@example.com', '北京科技大学'),
('李明', '软件工程', '专家', 52, '13800138002', 'liming@example.com', '清华大学'),
('王芳', '软件工程', '二级工程师', 35, '13800138003', 'wangfang@example.com', '中科院软件所'),
('赵强', '软件工程', '一级工程师', 28, '13800138004', 'zhaoqiang@example.com', '百度公司'),
('刘丽', '软件工程', '管理人员', 42, '13800138005', 'liuli@example.com', '腾讯公司'),
('陈伟', '软件工程', '专家', 38, '13800138006', 'chenwei@example.com', '北京理工大学'),
('杨静', '软件工程', '二级工程师', 33, '13800138007', 'yangjing@example.com', '阿里巴巴'),
('周华', '软件工程', '一级工程师', 29, '13800138008', 'zhouhua@example.com', '字节跳动'),

-- 计算机科学专业
('吴磊', '计算机科学', '专家', 48, '13800138009', 'wulei@example.com', '北京大学'),
('徐娜', '计算机科学', '专家', 41, '13800138010', 'xuna@example.com', '上海交通大学'),
('孙涛', '计算机科学', '二级工程师', 36, '13800138011', 'suntao@example.com', '华为公司'),
('马红', '计算机科学', '一级工程师', 31, '13800138012', 'mahong@example.com', '小米公司'),
('朱峰', '计算机科学', '管理人员', 44, '13800138013', 'zhufeng@example.com', '京东公司'),
('胡敏', '计算机科学', '专家', 39, '13800138014', 'humin@example.com', '复旦大学'),
('郭亮', '计算机科学', '二级工程师', 34, '13800138015', 'guoliang@example.com', '网易公司'),

-- 网络工程专业
('林超', '网络工程', '专家', 46, '13800138016', 'linchao@example.com', '中国移动'),
('何玲', '网络工程', '二级工程师', 37, '13800138017', 'heling@example.com', '中国电信'),
('罗军', '网络工程', '一级工程师', 30, '13800138018', 'luojun@example.com', '中国联通'),
('高燕', '网络工程', '管理人员', 43, '13800138019', 'gaoyan@example.com', '华三通信'),
('梁斌', '网络工程', '专家', 40, '13800138020', 'liangbin@example.com', '思科公司'),

-- 信息安全专业
('唐雪', '信息安全', '专家', 47, '13800138021', 'tangxue@example.com', '360公司'),
('韩东', '信息安全', '二级工程师', 35, '13800138022', 'handong@example.com', '启明星辰'),
('冯丽', '信息安全', '一级工程师', 32, '13800138023', 'fengli@example.com', '绿盟科技'),
('邓伟', '信息安全', '管理人员', 45, '13800138024', 'dengwei@example.com', '深信服'),
('曹敏', '信息安全', '专家', 41, '13800138025', 'caomin@example.com', '奇安信'),

-- 人工智能专业
('彭涛', '人工智能', '专家', 43, '13800138026', 'pengtao@example.com', '商汤科技'),
('蒋丽', '人工智能', '二级工程师', 36, '13800138027', 'jiangli@example.com', '旷视科技'),
('谢强', '人工智能', '一级工程师', 29, '13800138028', 'xieqiang@example.com', '科大讯飞'),
('董红', '人工智能', '管理人员', 42, '13800138029', 'donghong@example.com', '依图科技'),

-- 大数据专业
('薛峰', '大数据', '专家', 44, '13800138030', 'xuefeng@example.com', '滴滴出行'),
('范娜', '大数据', '二级工程师', 33, '13800138031', 'fanna@example.com', '美团公司'),
('石磊', '大数据', '一级工程师', 28, '13800138032', 'shilei@example.com', '快手科技'),

-- 云计算专业
('贺敏', '云计算', '专家', 39, '13800138033', 'hemin@example.com', '阿里云'),
('钟伟', '云计算', '二级工程师', 34, '13800138034', 'zhongwei@example.com', '腾讯云'),

-- 物联网专业
('姚丽', '物联网', '专家', 41, '13800138035', 'yaoli@example.com', '中兴通讯'),
('龚强', '物联网', '管理人员', 46, '13800138036', 'gongqiang@example.com', '海康威视');

-- 初始化默认筛选规则
INSERT INTO rules (name, description, major_ratios, level_ratios, age_under_45_ratio, total_count, is_default) VALUES
('默认筛选规则', 
 '系统默认的评委筛选规则，适用于一般性评审活动',
 '{"软件工程": 0.3, "计算机科学": 0.2, "网络工程": 0.15, "信息安全": 0.15, "人工智能": 0.1, "大数据": 0.05, "云计算": 0.03, "物联网": 0.02}',
 '{"专家": 0.4, "二级工程师": 0.3, "一级工程师": 0.2, "管理人员": 0.1}',
 0.6,
 10,
 TRUE);