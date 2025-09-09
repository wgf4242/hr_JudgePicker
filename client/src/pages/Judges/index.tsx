import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  message,
  Upload,
  Popconfirm,
  Card,
  Row,
  Col,
  Statistic,
  Tag
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UploadOutlined,
  DownloadOutlined,
  FileExcelOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import axios from 'axios';

const { Option } = Select;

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

interface JudgeForm {
  name: string;
  major: string;
  level: '专家' | '二级工程师' | '一级工程师' | '管理人员';
  age: number;
  phone?: string;
  email?: string;
  work_unit?: string;
}

const JudgesPage: React.FC = () => {
  const [judges, setJudges] = useState<Judge[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingJudge, setEditingJudge] = useState<Judge | null>(null);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });
  const [searchParams, setSearchParams] = useState({
    name: '',
    major: '',
    level: ''
  });
  const [statistics, setStatistics] = useState({
    total: 0,
    level_distribution: {},
    major_distribution: {}
  });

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

  const columns: ColumnsType<Judge> = [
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
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 180
    },
    {
      title: '工作单位',
      dataIndex: 'work_unit',
      key: 'work_unit',
      width: 150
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
      width: 120,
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
          <Popconfirm
            title="确定删除这个评委吗？"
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

  useEffect(() => {
    fetchJudges();
    fetchStatistics();
  }, [pagination.current, pagination.pageSize, searchParams]);

  const fetchJudges = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        size: pagination.pageSize,
        ...searchParams
      };
      const response = await axios.get('/api/judges/', { params });
      setJudges(response.data.data);
      setPagination(prev => ({
        ...prev,
        total: response.data.total
      }));
    } catch (error) {
      message.error('获取评委列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await axios.get('/api/judges/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('获取统计信息失败:', error);
    }
  };

  const handleAdd = () => {
    setEditingJudge(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (judge: Judge) => {
    setEditingJudge(judge);
    form.setFieldsValue(judge);
    setModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await axios.delete(`/api/judges/${id}`);
      message.success('删除成功');
      fetchJudges();
      fetchStatistics();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async (values: JudgeForm) => {
    try {
      if (editingJudge) {
        await axios.put(`/api/judges/${editingJudge.id}`, values);
        message.success('更新成功');
      } else {
        await axios.post('/api/judges', values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchJudges();
      fetchStatistics();
    } catch (error) {
      message.error(editingJudge ? '更新失败' : '创建失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await axios.get('/api/judges/export', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `评委列表_${new Date().toLocaleDateString()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch (error) {
      message.error('导出失败');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await axios.get('/api/data/judge-template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '评委导入模板.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('模板下载成功');
    } catch (error) {
      message.error('模板下载失败');
    }
  };

  const uploadProps = {
    name: 'file',
    action: '/api/judges/import',
    accept: '.xlsx,.xls',
    showUploadList: false,
    onChange(info: any) {
      if (info.file.status === 'done') {
        message.success('导入成功');
        fetchJudges();
        fetchStatistics();
      } else if (info.file.status === 'error') {
        message.error('导入失败');
      }
    }
  };

  const handleTableChange = (pagination: any) => {
    setPagination(pagination);
  };

  const handleSearch = (values: any) => {
    setSearchParams(values);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  return (
    <div>
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="总评委数" value={statistics.total} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="专家"
              value={statistics.level_distribution?.['专家'] || 0}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="二级工程师"
              value={statistics.level_distribution?.['二级工程师'] || 0}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="一级工程师/管理人员"
              value={(statistics.level_distribution?.['一级工程师'] || 0) + (statistics.level_distribution?.['管理人员'] || 0)}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 搜索表单 */}
      <Card style={{ marginBottom: 16 }}>
        <Form
          layout="inline"
          onFinish={handleSearch}
          initialValues={searchParams}
        >
          <Form.Item name="name" label="姓名">
            <Input placeholder="请输入姓名" allowClear />
          </Form.Item>
          <Form.Item name="major" label="专业">
            <Input placeholder="请输入专业" allowClear />
          </Form.Item>
          <Form.Item name="level" label="级别">
            <Select placeholder="请选择级别" allowClear style={{ width: 120 }}>
              <Option value="专家">专家</Option>
              <Option value="二级工程师">二级工程师</Option>
              <Option value="一级工程师">一级工程师</Option>
              <Option value="管理人员">管理人员</Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                搜索
              </Button>
              <Button onClick={() => {
                setSearchParams({ name: '', major: '', level: '' });
                setPagination(prev => ({ ...prev, current: 1 }));
              }}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      {/* 操作按钮 */}
      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增评委
            </Button>
            <Upload {...uploadProps}>
              <Button icon={<UploadOutlined />}>
                批量导入
              </Button>
            </Upload>
            <Button icon={<FileExcelOutlined />} onClick={handleDownloadTemplate}>
              下载模板
            </Button>
          </Space>
          <Space>
            <Button icon={<DownloadOutlined />} onClick={handleExport}>
              导出Excel
            </Button>
            <Button icon={<ReloadOutlined />} onClick={fetchJudges}>
              刷新
            </Button>
          </Space>
        </div>

        {/* 评委表格 */}
        <Table
          columns={columns}
          dataSource={judges}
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

      {/* 新增/编辑模态框 */}
      <Modal
        title={editingJudge ? '编辑评委' : '新增评委'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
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
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="major"
                label="专业"
                rules={[{ required: true, message: '请输入专业' }]}
              >
                <Input placeholder="请输入专业" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="level"
                label="级别"
                rules={[{ required: true, message: '请选择级别' }]}
              >
                <Select placeholder="请选择级别">
                  <Option value="专家">专家</Option>
                  <Option value="二级工程师">二级工程师</Option>
                  <Option value="一级工程师">一级工程师</Option>
                  <Option value="管理人员">管理人员</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="age"
                label="年龄"
                rules={[{ required: true, message: '请输入年龄' }]}
              >
                <InputNumber
                  placeholder="请输入年龄"
                  min={18}
                  max={100}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="phone" label="电话">
                <Input placeholder="请输入电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="邮箱">
                <Input placeholder="请输入邮箱" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="work_unit" label="工作单位">
            <Input placeholder="请输入工作单位" />
          </Form.Item>
          <Form.Item style={{ textAlign: 'right', marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                {editingJudge ? '更新' : '创建'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default JudgesPage;
