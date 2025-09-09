import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  InputNumber,
  Switch,
  message,
  Card,
  Row,
  Col,
  Popconfirm,
  Tag,
  Divider,
  Typography
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  StarOutlined,
  StarFilled,
  ReloadOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import axios from 'axios';

const { Title, Text } = Typography;

interface Rule {
  id: number;
  name: string;
  description?: string;
  total_count: number;
  major_ratios: Record<string, number>;
  level_ratios: Record<string, number>;
  age_under_45_ratio: number;
  is_default: boolean;
  created_at: string;
}

interface RuleForm {
  name: string;
  description?: string;
  total_count: number;
  // 专业比例
  construction_ratio: number;
  mechanical_ratio: number;
  electrical_ratio: number;
  other_ratio: number;
  // 级别比例
  expert_ratio: number;
  senior_engineer_ratio: number;
  junior_engineer_ratio: number;
  manager_ratio: number;
  age_under_45_ratio: number;
}

const RulesPage: React.FC = () => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [form] = Form.useForm();

  const columns: ColumnsType<Rule> = [
    {
      title: '规则名称',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (text, record) => (
        <Space>
          {text}
          {record.is_default && (
            <Tag color="gold" icon={<StarFilled />}>
              默认
            </Tag>
          )}
        </Space>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 200,
      ellipsis: true
    },
    {
      title: '总人数',
      dataIndex: 'total_count',
      key: 'total_count',
      width: 80,
      align: 'center'
    },
    {
      title: '专业比例',
      key: 'major_ratio',
      width: 200,
      render: (_, record) => (
        <Space direction="vertical" size="small">
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {Object.entries(record.major_ratios || {}).map(([key, value]) => 
              `${key}: ${(value * 100).toFixed(0)}%`
            ).join(' | ')}
          </Text>
        </Space>
      )
    },
    {
      title: '级别比例',
      key: 'level_ratio',
      width: 200,
      render: (_, record) => (
        <Space direction="vertical" size="small">
          <Text type="secondary" style={{ fontSize: '12px' }}>
            {Object.entries(record.level_ratios || {}).map(([key, value]) => 
              `${key}: ${(value * 100).toFixed(0)}%`
            ).join(' | ')}
          </Text>
        </Space>
      )
    },
    {
      title: '年龄比例',
      key: 'age_ratio',
      width: 150,
      render: (_, record) => (
        <Text type="secondary" style={{ fontSize: '12px' }}>
          45岁以下: {(record.age_under_45_ratio * 100).toFixed(0)}%
        </Text>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (date: string) => new Date(date).toLocaleDateString()
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {!record.is_default && (
            <Button
              type="link"
              size="small"
              icon={<StarOutlined />}
              onClick={() => handleSetDefault(record.id)}
            >
              设为默认
            </Button>
          )}
          <Popconfirm
            title="确定删除这个规则吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
            disabled={record.is_default}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
              disabled={record.is_default}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/rules');
      console.log('API返回的数据:', response.data);
      if (response.data && response.data.length > 0) {
        console.log('第一条规则的level_ratios:', response.data[0].level_ratios);
        console.log('level_ratios类型:', typeof response.data[0].level_ratios);
        console.log('major_ratios:', response.data[0].major_ratios);
        console.log('major_ratios类型:', typeof response.data[0].major_ratios);
      }
      setRules(response.data);
    } catch (error) {
      message.error('获取规则列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingRule(null);
    form.resetFields();
    // 设置默认值
    form.setFieldsValue({
      total_count: 7,
      // 专业比例默认值
      construction_ratio: 0.4,
      mechanical_ratio: 0.3,
      electrical_ratio: 0.2,
      other_ratio: 0.1,
      // 级别比例默认值
      expert_ratio: 0.4,
      senior_engineer_ratio: 0.3,
      junior_engineer_ratio: 0.2,
      manager_ratio: 0.1,
      age_under_45_ratio: 0.4
    });
    setModalVisible(true);
  };

  const handleEdit = (rule: Rule) => {
    setEditingRule(rule);
    // 将后端数据结构映射到前端表单字段
    const formValues = {
      name: rule.name,
      description: rule.description,
      total_count: rule.total_count,
      // 专业比例映射
      construction_ratio: rule.major_ratios?.['建筑工程'] || 0,
      mechanical_ratio: rule.major_ratios?.['机械工程'] || 0,
      electrical_ratio: rule.major_ratios?.['电气工程'] || 0,
      other_ratio: rule.major_ratios?.['其他'] || 0,
      // 级别比例映射
      expert_ratio: rule.level_ratios?.['专家'] || 0,
      senior_engineer_ratio: rule.level_ratios?.['二级工程师'] || 0,
      junior_engineer_ratio: rule.level_ratios?.['一级工程师'] || 0,
      manager_ratio: rule.level_ratios?.['管理人员'] || 0,
      age_under_45_ratio: rule.age_under_45_ratio
    };
    form.setFieldsValue(formValues);
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await axios.delete(`/api/rules/${id}`);
      message.success('删除成功');
      fetchRules();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await axios.post(`/api/rules/${id}/set-default`);
      message.success('设置默认规则成功');
      fetchRules();
    } catch (error) {
      message.error('设置默认规则失败');
    }
  };

  const handleSubmit = async (values: RuleForm) => {
    // 验证专业比例总和
    const majorTotal = values.construction_ratio + values.mechanical_ratio + values.electrical_ratio + values.other_ratio;
    if (Math.abs(majorTotal - 1) > 0.01) {
      message.error('专业比例总和必须等于100%');
      return;
    }

    // 验证级别比例总和
    const levelTotal = values.expert_ratio + values.senior_engineer_ratio + values.junior_engineer_ratio + values.manager_ratio;
    if (Math.abs(levelTotal - 1) > 0.01) {
      message.error('级别比例总和必须等于100%');
      return;
    }

    // 转换为后端期望的数据格式
    const submitData = {
      name: values.name,
      description: values.description,
      total_count: values.total_count,
      major_ratios: {
        '建筑工程': values.construction_ratio,
        '机械工程': values.mechanical_ratio,
        '电气工程': values.electrical_ratio,
        '其他': values.other_ratio
      },
      level_ratios: {
        '专家': values.expert_ratio,
        '二级工程师': values.senior_engineer_ratio,
        '一级工程师': values.junior_engineer_ratio,
        '管理人员': values.manager_ratio
      },
      age_under_45_ratio: values.age_under_45_ratio
    };

    try {
      if (editingRule) {
        await axios.put(`/api/rules/${editingRule.id}`, submitData);
        message.success('更新成功');
      } else {
        await axios.post('/api/rules', submitData);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchRules();
    } catch (error) {
      console.error('提交错误:', error);
      message.error(editingRule ? '更新失败' : '创建失败');
    }
  };

  const validateRatio = (rule: any, value: number) => {
    if (value < 0 || value > 1) {
      return Promise.reject(new Error('比例必须在0-1之间'));
    }
    return Promise.resolve();
  };

  return (
    <div>
      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <Title level={4} style={{ margin: 0 }}>筛选规则管理</Title>
            <Text type="secondary">配置评委抽取的各项比例规则</Text>
          </div>
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增规则
            </Button>
            <Button icon={<ReloadOutlined />} onClick={fetchRules}>
              刷新
            </Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={rules}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/共 ${total} 条`
          }}
          scroll={{ x: 1000 }}
        />
      </Card>

      {/* 新增/编辑模态框 */}
      <Modal
        title={editingRule ? '编辑规则' : '新增规则'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="规则名称"
                rules={[{ required: true, message: '请输入规则名称' }]}
              >
                <Input placeholder="请输入规则名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="total_count"
                label="总抽取人数"
                rules={[{ required: true, message: '请输入总抽取人数' }]}
              >
                <InputNumber
                  placeholder="请输入总抽取人数"
                  min={1}
                  max={50}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="description" label="规则描述">
            <Input.TextArea placeholder="请输入规则描述" rows={2} />
          </Form.Item>

          <Divider orientation="left">专业比例配置</Divider>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item
                name="construction_ratio"
                label="建筑工程比例"
                rules={[
                  { required: true, message: '请输入建筑工程比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.4"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="mechanical_ratio"
                label="机械工程比例"
                rules={[
                  { required: true, message: '请输入机械工程比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.3"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="electrical_ratio"
                label="电气工程比例"
                rules={[
                  { required: true, message: '请输入电气工程比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.2"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="other_ratio"
                label="其他专业比例"
                rules={[
                  { required: true, message: '请输入其他专业比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.1"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">级别比例配置</Divider>
          <Row gutter={16}>
            <Col span={6}>
              <Form.Item
                name="expert_ratio"
                label="专家比例"
                rules={[
                  { required: true, message: '请输入专家比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.4"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="senior_engineer_ratio"
                label="二级工程师比例"
                rules={[
                  { required: true, message: '请输入二级工程师比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.3"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="junior_engineer_ratio"
                label="一级工程师比例"
                rules={[
                  { required: true, message: '请输入一级工程师比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.2"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="manager_ratio"
                label="管理人员比例"
                rules={[
                  { required: true, message: '请输入管理人员比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.1"
                  min={0}
                  max={1}
                  step={0.1}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">年龄比例配置</Divider>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="age_under_45_ratio"
                label="45岁以下比例"
                rules={[
                  { required: true, message: '请输入45岁以下比例' },
                  { validator: validateRatio }
                ]}
              >
                <InputNumber
                  placeholder="0.30"
                  min={0}
                  max={1}
                  step={0.01}
                  style={{ width: '100%' }}
                  formatter={value => `${(Number(value) * 100).toFixed(0)}%`}
                  parser={value => Number(value!.replace('%', '')) / 100}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ textAlign: 'right', marginBottom: 0, marginTop: 24 }}>
            <Space>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingRule ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default RulesPage;
