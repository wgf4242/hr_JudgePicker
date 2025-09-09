import React, { useState, useEffect } from 'react';
import {
  Card,
  Button,
  Select,
  Table,
  Space,
  message,
  Modal,
  Form,
  Input,
  Row,
  Col,
  Statistic,
  Tag,
  Typography,
  Divider,
  Alert,
  Spin,
  Popconfirm
} from 'antd';
import {
  PlayCircleOutlined,
  ReloadOutlined,
  SwapOutlined,
  SaveOutlined,
  EyeOutlined,
  SettingOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import axios from 'axios';

const { Option } = Select;
const { Title, Text } = Typography;
const { TextArea } = Input;

interface Rule {
  id: number;
  name: string;
  description?: string;
  total_count: number;
  senior_ratio: number;
  intermediate_ratio: number;
  junior_ratio: number;
  age_30_below_ratio: number;
  age_30_50_ratio: number;
  age_50_above_ratio: number;
  is_default: boolean;
}

interface Judge {
  id: number;
  name: string;
  major: string;
  level: '专家' | '二级工程师' | '一级工程师' | '管理人员';
  age: number;
  phone?: string;
  email?: string;
  work_unit?: string;
  created_at: string;
}

interface ExtractResult {
  judges: Judge[];
  statistics: {
    total: number;
    senior: number;
    intermediate: number;
    junior: number;
    age_30_below: number;
    age_30_50: number;
    age_50_above: number;
  };
  rule_info: Rule;
}

interface ReplaceCandidate {
  id: number;
  name: string;
  major: string;
  level: string;
  age: number;
  similarity_score: number;
}

const ExtractPage: React.FC = () => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<number | null>(null);
  const [extractResult, setExtractResult] = useState<ExtractResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveModalVisible, setSaveModalVisible] = useState(false);
  const [replaceModalVisible, setReplaceModalVisible] = useState(false);
  const [replacingJudge, setReplacingJudge] = useState<Judge | null>(null);
  const [replaceCandidates, setReplaceCandidates] = useState<ReplaceCandidate[]>([]);
  const [form] = Form.useForm();

  const levelMap = {
    '专家': '专家',
    '二级工程师': '二级工程师',
    '一级工程师': '一级工程师',
    '管理人员': '管理人员'
  };

  const levelColors = {
    '专家': 'red',
    '二级工程师': 'orange',
    '一级工程师': 'blue',
    '管理人员': 'green'
  };

  const extractColumns: ColumnsType<Judge> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100
    },
    {
      title: '专业',
      dataIndex: 'major',
      key: 'major',
      width: 120
    },
    {
      title: '级别',
      dataIndex: 'level',
      key: 'level',
      width: 80,
      render: (level: string) => (
        <Tag color={levelColors[level as keyof typeof levelColors]}>
          {levelMap[level as keyof typeof levelMap]}
        </Tag>
      )
    },
    {
      title: '年龄',
      dataIndex: 'age',
      key: 'age',
      width: 60
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 120
    },
    {
      title: '工作单位',
      dataIndex: 'work_unit',
      key: 'work_unit',
      width: 150,
      ellipsis: true
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          icon={<SwapOutlined />}
          onClick={() => handleReplace(record)}
        >
          替换
        </Button>
      )
    }
  ];

  const candidateColumns: ColumnsType<ReplaceCandidate> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '专业',
      dataIndex: 'major',
      key: 'major'
    },
    {
      title: '级别',
      dataIndex: 'level',
      key: 'level',
      render: (level: string) => (
        <Tag color={levelColors[level as keyof typeof levelColors]}>
          {levelMap[level as keyof typeof levelMap]}
        </Tag>
      )
    },
    {
      title: '年龄',
      dataIndex: 'age',
      key: 'age'
    },
    {
      title: '匹配度',
      dataIndex: 'similarity_score',
      key: 'similarity_score',
      render: (score: number) => (
        <Tag color={score > 0.8 ? 'green' : score > 0.6 ? 'orange' : 'red'}>
          {(score * 100).toFixed(0)}%
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          onClick={() => handleConfirmReplace(record)}
        >
          选择
        </Button>
      )
    }
  ];

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const response = await axios.get('/api/rules');
      setRules(response.data);
      // 自动选择默认规则
      const defaultRule = response.data.find((rule: Rule) => rule.is_default);
      if (defaultRule) {
        setSelectedRuleId(defaultRule.id);
      }
    } catch (error) {
      message.error('获取规则列表失败');
    }
  };

  const handleExtract = async () => {
    if (!selectedRuleId) {
      message.warning('请选择抽取规则');
      return;
    }

    const selectedRule = rules.find(rule => rule.id === selectedRuleId);
    if (!selectedRule) {
      message.error('未找到选中的规则');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/extract/execute', {
        rule_id: selectedRuleId,
        total_count: selectedRule.total_count
      });
      setExtractResult(response.data);
      message.success('抽取完成');
    } catch (error: any) {
      message.error(error.response?.data?.detail || '抽取失败');
    } finally {
      setLoading(false);
    }
  };

  const handleReplace = async (judge: Judge) => {
    setReplacingJudge(judge);
    setLoading(true);
    try {
      const response = await axios.get(`/api/extract/replace-candidates/${judge.id}`);
      setReplaceCandidates(response.data);
      setReplaceModalVisible(true);
    } catch (error) {
      message.error('获取替换候选人失败');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReplace = async (candidate: ReplaceCandidate) => {
    if (!replacingJudge || !extractResult) return;

    try {
      const response = await axios.post('/api/extract/replace', {
        original_judge_id: replacingJudge.id,
        new_judge_id: candidate.id
      });
      setExtractResult(response.data);
      setReplaceModalVisible(false);
      setReplacingJudge(null);
      message.success('替换成功');
    } catch (error: any) {
      message.error(error.response?.data?.detail || '替换失败');
    }
  };

  const handleSave = async (values: { name: string; description?: string }) => {
    if (!extractResult) return;

    try {
      await axios.post('/api/extract/save', {
        name: values.name,
        description: values.description,
        judges: extractResult.judges,
        rule_id: selectedRuleId
      });
      message.success('保存成功');
      setSaveModalVisible(false);
      form.resetFields();
    } catch (error) {
      message.error('保存失败');
    }
  };

  const handlePreview = () => {
    if (!extractResult) return;

    const content = `抽取规则：${extractResult.rule_info.name}\n` +
      `抽取时间：${new Date().toLocaleString()}\n` +
      `总人数：${extractResult.statistics.total}\n\n` +
      `级别统计：\n` +
      `- 专家/二级工程师：${extractResult.statistics.senior}人\n` +
      `- 一级工程师：${extractResult.statistics.intermediate}人\n` +
      `- 管理人员：${extractResult.statistics.junior}人\n\n` +
      `年龄统计：\n` +
      `- 30岁以下：${extractResult.statistics.age_30_below}人\n` +
      `- 30-50岁：${extractResult.statistics.age_30_50}人\n` +
      `- 50岁以上：${extractResult.statistics.age_50_above}人\n\n` +
      `评委名单：\n` +
      extractResult.judges.map((judge, index) => 
        `${index + 1}. ${judge.name} - ${judge.major} - ${levelMap[judge.level]} - ${judge.age}岁`
      ).join('\n');

    Modal.info({
      title: '抽取结果预览',
      content: (
        <pre style={{ whiteSpace: 'pre-wrap', maxHeight: '400px', overflow: 'auto' }}>
          {content}
        </pre>
      ),
      width: 600
    });
  };

  const selectedRule = rules.find(rule => rule.id === selectedRuleId);

  return (
    <div>
      {/* 规则选择和操作区 */}
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={8}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Text strong>选择抽取规则：</Text>
              <Select
                style={{ width: '100%' }}
                placeholder="请选择抽取规则"
                value={selectedRuleId}
                onChange={setSelectedRuleId}
              >
                {rules.map(rule => (
                  <Option key={rule.id} value={rule.id}>
                    <Space>
                      {rule.name}
                      {rule.is_default && <Tag color="gold">默认</Tag>}
                    </Space>
                  </Option>
                ))}
              </Select>
            </Space>
          </Col>
          <Col span={8}>
            {selectedRule && (
              <Space direction="vertical">
                <Text strong>规则详情：</Text>
                <Text type="secondary">
                  总人数：{selectedRule.total_count}人 | 
                  专家：{((selectedRule.level_ratios?.专家 || 0) * 100).toFixed(0)}% | 
                  二级工程师：{((selectedRule.level_ratios?.二级工程师 || 0) * 100).toFixed(0)}% | 
                  一级工程师：{((selectedRule.level_ratios?.一级工程师 || 0) * 100).toFixed(0)}% | 
                  管理人员：{((selectedRule.level_ratios?.管理人员 || 0) * 100).toFixed(0)}%
                </Text>
              </Space>
            )}
          </Col>
          <Col span={8}>
            <Space>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleExtract}
                loading={loading}
                disabled={!selectedRuleId}
              >
                开始抽取
              </Button>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => setExtractResult(null)}
                disabled={!extractResult}
              >
                重置
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>

      {/* 抽取结果展示 */}
      {extractResult && (
        <>
          {/* 统计信息 */}
          <Card style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={4}>
                <Statistic title="总人数" value={extractResult.statistics.total} />
              </Col>
              <Col span={4}>
                <Statistic 
                  title="专家/二级工程师" 
                  value={extractResult.statistics.senior} 
                  valueStyle={{ color: '#cf1322' }}
                />
              </Col>
              <Col span={4}>
                <Statistic 
                  title="一级工程师" 
                  value={extractResult.statistics.intermediate} 
                  valueStyle={{ color: '#fa8c16' }}
                />
              </Col>
              <Col span={4}>
                <Statistic 
                  title="管理人员" 
                  value={extractResult.statistics.junior} 
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
              <Col span={4}>
                <Statistic title="30岁以下" value={extractResult.statistics.age_30_below} />
              </Col>
              <Col span={4}>
                <Statistic title="30-50岁" value={extractResult.statistics.age_30_50} />
              </Col>
            </Row>
          </Card>

          {/* 抽取结果表格 */}
          <Card>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title level={4} style={{ margin: 0 }}>抽取结果</Title>
              <Space>
                <Button
                  icon={<EyeOutlined />}
                  onClick={handlePreview}
                >
                  预览
                </Button>
                <Button
                  type="primary"
                  icon={<SaveOutlined />}
                  onClick={() => setSaveModalVisible(true)}
                >
                  保存结果
                </Button>
              </Space>
            </div>

            <Alert
              message="提示"
              description="您可以点击'替换'按钮来手动调整抽取结果，系统会推荐相似的候选评委。"
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />

            <Table
              columns={extractColumns}
              dataSource={extractResult.judges}
              rowKey="id"
              pagination={false}
              scroll={{ x: 800 }}
            />
          </Card>
        </>
      )}

      {/* 保存结果模态框 */}
      <Modal
        title="保存抽取结果"
        open={saveModalVisible}
        onCancel={() => setSaveModalVisible(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
        >
          <Form.Item
            name="name"
            label="结果名称"
            rules={[{ required: true, message: '请输入结果名称' }]}
          >
            <Input placeholder="请输入结果名称" />
          </Form.Item>
          <Form.Item name="description" label="结果描述">
            <TextArea placeholder="请输入结果描述" rows={3} />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setSaveModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 替换评委模态框 */}
      <Modal
        title={`替换评委：${replacingJudge?.name}`}
        open={replaceModalVisible}
        onCancel={() => {
          setReplaceModalVisible(false);
          setReplacingJudge(null);
        }}
        footer={null}
        width={800}
      >
        <Spin spinning={loading}>
          <Alert
            message="替换说明"
            description="系统根据专业、级别、年龄等因素为您推荐了相似的候选评委，匹配度越高越相似。"
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <Table
            columns={candidateColumns}
            dataSource={replaceCandidates}
            rowKey="id"
            pagination={false}
            size="small"
          />
        </Spin>
      </Modal>
    </div>
  );
};

export default ExtractPage;