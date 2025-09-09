import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  message,
  Card,
  Tag,
  Typography,
  Popconfirm,
  Input,
  Select,
  DatePicker,
  Form,
  Row,
  Col,
  Descriptions,
  Divider
} from 'antd';
import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  DownloadOutlined,
  ReloadOutlined,
  SearchOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import axios from 'axios';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { TextArea } = Input;
const { Option } = Select;

interface ExtractResult {
  id: number;
  name: string;
  description?: string;
  rule_name: string;
  judge_count: number;
  text_snapshot: string;
  created_at: string;
  updated_at: string;
}

interface Judge {
  id: number;
  name: string;
  major: string;
  level: 'senior' | 'intermediate' | 'junior';
  age: number;
  phone?: string;
  email?: string;
  work_unit?: string;
}

interface ResultDetail {
  id: number;
  name: string;
  description?: string;
  rule_name: string;
  judges: Judge[];
  text_snapshot: string;
  statistics: {
    total: number;
    senior: number;
    intermediate: number;
    junior: number;
    age_30_below: number;
    age_30_50: number;
    age_50_above: number;
  };
  created_at: string;
  updated_at: string;
}

const ResultsPage: React.FC = () => {
  const [results, setResults] = useState<ExtractResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [snapshotModalVisible, setSnapshotModalVisible] = useState(false);
  const [selectedResult, setSelectedResult] = useState<ResultDetail | null>(null);
  const [editingResult, setEditingResult] = useState<ExtractResult | null>(null);
  const [form] = Form.useForm();
  const [searchForm] = Form.useForm();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  const [searchParams, setSearchParams] = useState({
    name: '',
    rule_name: '',
    start_date: '',
    end_date: ''
  });

  const levelMap = {
    senior: '高级',
    intermediate: '中级',
    junior: '初级'
  };

  const levelColors = {
    senior: 'red',
    intermediate: 'orange',
    junior: 'green'
  };

  const columns: ColumnsType<ExtractResult> = [
    {
      title: '结果名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      ellipsis: true
    },
    {
      title: '使用规则',
      dataIndex: 'rule_name',
      key: 'rule_name',
      width: 150
    },
    {
      title: '评委人数',
      dataIndex: 'judge_count',
      key: 'judge_count',
      width: 100,
      align: 'center'
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      width: 200,
      ellipsis: true,
      render: (text: string) => text || '-'
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '更新时间',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 150,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record.id)}
          >
            查看
          </Button>
          <Button
            type="link"
            size="small"
            icon={<FileTextOutlined />}
            onClick={() => handleViewSnapshot(record.id)}
          >
            快照
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            icon={<DownloadOutlined />}
            onClick={() => handleExport(record.id)}
          >
            导出
          </Button>
          <Popconfirm
            title="确定删除这个结果吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const judgeColumns: ColumnsType<Judge> = [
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
      ellipsis: true
    }
  ];

  useEffect(() => {
    fetchResults();
  }, [pagination.current, pagination.pageSize, searchParams]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        size: pagination.pageSize,
        ...searchParams
      };
      const response = await axios.get('/api/results', { params });
      setResults(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.length
      }));
    } catch (error) {
      message.error('获取结果列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (id: number) => {
    try {
      const response = await axios.get(`/api/results/${id}`);
      setSelectedResult(response.data);
      setDetailModalVisible(true);
    } catch (error) {
      message.error('获取结果详情失败');
    }
  };

  const handleViewSnapshot = async (id: number) => {
    try {
      const response = await axios.get(`/api/results/${id}/snapshot`);
      setSelectedResult({ ...selectedResult, text_snapshot: response.data.text_snapshot } as ResultDetail);
      setSnapshotModalVisible(true);
    } catch (error) {
      message.error('获取文本快照失败');
    }
  };

  const handleEdit = (result: ExtractResult) => {
    setEditingResult(result);
    form.setFieldsValue({
      name: result.name,
      description: result.description
    });
    setEditModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await axios.delete(`/api/results/${id}`);
      message.success('删除成功');
      fetchResults();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleExport = async (id: number) => {
    try {
      const response = await axios.get(`/api/results/${id}/export`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `抽取结果_${new Date().toLocaleDateString()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch (error) {
      message.error('导出失败');
    }
  };

  const handleUpdate = async (values: { name: string; description?: string }) => {
    if (!editingResult) return;

    try {
      await axios.put(`/api/results/${editingResult.id}`, values);
      message.success('更新成功');
      setEditModalVisible(false);
      setEditingResult(null);
      form.resetFields();
      fetchResults();
    } catch (error) {
      message.error('更新失败');
    }
  };

  const handleSearch = (values: any) => {
    const params = {
      name: values.name || '',
      rule_name: values.rule_name || '',
      start_date: values.date_range?.[0]?.format('YYYY-MM-DD') || '',
      end_date: values.date_range?.[1]?.format('YYYY-MM-DD') || ''
    };
    setSearchParams(params);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleTableChange = (pagination: any) => {
    setPagination(pagination);
  };

  return (
    <div>
      {/* 搜索表单 */}
      <Card style={{ marginBottom: 16 }}>
        <Form
          form={searchForm}
          layout="inline"
          onFinish={handleSearch}
        >
          <Form.Item name="name" label="结果名称">
            <Input placeholder="请输入结果名称" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="rule_name" label="使用规则">
            <Input placeholder="请输入规则名称" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="date_range" label="创建时间">
            <RangePicker style={{ width: 300 }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>
                搜索
              </Button>
              <Button onClick={() => {
                searchForm.resetFields();
                setSearchParams({ name: '', rule_name: '', start_date: '', end_date: '' });
                setPagination(prev => ({ ...prev, current: 1 }));
              }}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {/* 结果列表 */}
      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title level={4} style={{ margin: 0 }}>抽取结果管理</Title>
          <Button icon={<ReloadOutlined />} onClick={fetchResults}>
            刷新
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={results}
          rowKey="id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/共 ${total} 条`
          }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
        />
      </Card>

      {/* 详情模态框 */}
      <Modal
        title="抽取结果详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={1000}
      >
        {selectedResult && (
          <div>
            <Descriptions bordered column={2} style={{ marginBottom: 16 }}>
              <Descriptions.Item label="结果名称">{selectedResult.name}</Descriptions.Item>
              <Descriptions.Item label="使用规则">{selectedResult.rule_name}</Descriptions.Item>
              <Descriptions.Item label="总人数">{selectedResult.statistics.total}</Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(selectedResult.created_at).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="描述" span={2}>
                {selectedResult.description || '-'}
              </Descriptions.Item>
            </Descriptions>

            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <Card size="small">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#cf1322' }}>
                      {selectedResult.statistics.senior}
                    </div>
                    <div>高级评委</div>
                  </div>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#fa8c16' }}>
                      {selectedResult.statistics.intermediate}
                    </div>
                    <div>中级评委</div>
                  </div>
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#52c41a' }}>
                      {selectedResult.statistics.junior}
                    </div>
                    <div>初级评委</div>
                  </div>
                </Card>
              </Col>
            </Row>

            <Divider>评委名单</Divider>
            <Table
              columns={judgeColumns}
              dataSource={selectedResult.judges}
              rowKey="id"
              pagination={false}
              size="small"
              scroll={{ x: 600 }}
            />
          </div>
        )}
      </Modal>

      {/* 编辑模态框 */}
      <Modal
        title="编辑结果信息"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingResult(null);
          form.resetFields();
        }}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleUpdate}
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
              <Button onClick={() => {
                setEditModalVisible(false);
                setEditingResult(null);
                form.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                更新
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* 文本快照模态框 */}
      <Modal
        title="文本快照"
        open={snapshotModalVisible}
        onCancel={() => setSnapshotModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setSnapshotModalVisible(false)}>
            关闭
          </Button>
        ]}
        width={800}
      >
        {selectedResult && (
          <pre style={{ 
            whiteSpace: 'pre-wrap', 
            maxHeight: '500px', 
            overflow: 'auto',
            background: '#f5f5f5',
            padding: '16px',
            borderRadius: '6px'
          }}>
            {selectedResult.text_snapshot}
          </pre>
        )}
      </Modal>
    </div>
  );
};

export default ResultsPage;