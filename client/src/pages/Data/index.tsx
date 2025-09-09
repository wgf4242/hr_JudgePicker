import React, { useState } from 'react';
import {
  Card,
  Button,
  Space,
  Upload,
  message,
  Modal,
  Progress,
  Typography,
  Divider,
  Row,
  Col,
  Statistic,
  Popconfirm,
  Alert
} from 'antd';
import {
  DownloadOutlined,
  UploadOutlined,
  DeleteOutlined,
  FileExcelOutlined,
  DatabaseOutlined,
  ReloadOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import type { UploadProps } from 'antd';
import axios from 'axios';

const { Title, Text } = Typography;

interface UploadResult {
  success_count: number;
  error_count: number;
  errors: string[];
}

const DataPage: React.FC = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [resultModalVisible, setResultModalVisible] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [clearing, setClearing] = useState(false);

  // 下载评委导入模板
  const handleDownloadJudgeTemplate = () => {
    const link = document.createElement('a');
    link.href = '/judge_import_template.xlsx';
    link.setAttribute('download', '评委导入模板.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    message.success('模板下载成功');
  };

  // 下载筛选规则导入模板
  const handleDownloadRuleTemplate = () => {
    const link = document.createElement('a');
    link.href = '/rule_import_template.xlsx';
    link.setAttribute('download', '筛选规则导入模板.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    message.success('模板下载成功');
  };

  // 批量导入评委
  const handleJudgeUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await axios.post('/api/data/import/judges', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      });
      
      setUploadResult(response.data);
      setResultModalVisible(true);
      message.success('评委导入完成');
    } catch (error: any) {
      if (error.response?.data?.detail) {
        message.error(`导入失败: ${error.response.data.detail}`);
      } else {
        message.error('评委导入失败');
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // 批量导入筛选规则
  const handleRuleUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setUploadProgress(0);

    try {
      const response = await axios.post('/api/data/import/rules', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      });
      
      setUploadResult(response.data);
      setResultModalVisible(true);
      message.success('筛选规则导入完成');
    } catch (error: any) {
      if (error.response?.data?.detail) {
        message.error(`导入失败: ${error.response.data.detail}`);
      } else {
        message.error('筛选规则导入失败');
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  // 生成模拟数据
  const handleGenerateData = async () => {
    setGenerating(true);
    try {
      await axios.post('/api/data/generate');
      message.success('模拟数据生成成功');
    } catch (error) {
      message.error('模拟数据生成失败');
    } finally {
      setGenerating(false);
    }
  };

  // 清空所有数据
  const handleClearData = async () => {
    setClearing(true);
    try {
      await axios.delete('/api/data/clear');
      message.success('数据清空成功');
    } catch (error) {
      message.error('数据清空失败');
    } finally {
      setClearing(false);
    }
  };

  // 导出评委数据
  const handleExportJudges = async () => {
    try {
      const response = await axios.get('/api/data/export/judges', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `评委数据_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('评委数据导出成功');
    } catch (error: any) {
      if (error.response?.status === 404) {
        message.warning('没有评委数据可导出');
      } else {
        message.error('评委数据导出失败');
      }
    }
  };

  // 导出筛选规则数据
  const handleExportRules = async () => {
    try {
      const response = await axios.get('/api/data/export/rules', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `筛选规则_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('筛选规则导出成功');
    } catch (error: any) {
      if (error.response?.status === 404) {
        message.warning('没有筛选规则数据可导出');
      } else {
        message.error('筛选规则导出失败');
      }
    }
  };

  // 导出抽取结果数据
  const handleExportResults = async () => {
    try {
      const response = await axios.get('/api/data/export/results', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `抽取结果_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('抽取结果导出成功');
    } catch (error: any) {
      if (error.response?.status === 404) {
        message.warning('没有抽取结果数据可导出');
      } else {
        message.error('抽取结果导出失败');
      }
    }
  };

  const judgeUploadProps: UploadProps = {
    name: 'file',
    accept: '.xlsx,.xls',
    showUploadList: false,
    beforeUpload: (file) => {
      const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.type === 'application/vnd.ms-excel';
      if (!isExcel) {
        message.error('只能上传 Excel 文件!');
        return false;
      }
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('文件大小不能超过 10MB!');
        return false;
      }
      handleJudgeUpload(file);
      return false;
    }
  };

  const ruleUploadProps: UploadProps = {
    name: 'file',
    accept: '.xlsx,.xls',
    showUploadList: false,
    beforeUpload: (file) => {
      const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.type === 'application/vnd.ms-excel';
      if (!isExcel) {
        message.error('只能上传 Excel 文件!');
        return false;
      }
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('文件大小不能超过 10MB!');
        return false;
      }
      handleRuleUpload(file);
      return false;
    }
  };

  return (
    <div>
      <Title level={3}>数据管理</Title>
      
      {/* 模板下载 */}
      <Card title="模板下载" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <FileExcelOutlined style={{ fontSize: '48px', color: '#52c41a', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>评委导入模板</Text>
                <br />
                <Text type="secondary">包含评委基本信息字段</Text>
              </div>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleDownloadJudgeTemplate}
              >
                下载模板
              </Button>
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <FileExcelOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>筛选规则导入模板</Text>
                <br />
                <Text type="secondary">包含筛选规则配置字段</Text>
              </div>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleDownloadRuleTemplate}
              >
                下载模板
              </Button>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 数据导入 */}
      <Card title="数据导入" style={{ marginBottom: 16 }}>
        <Alert
          message="导入说明"
          description="请先下载对应的模板文件，按照模板格式填写数据后再进行导入。支持 .xlsx 和 .xls 格式，文件大小不超过 10MB。"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Row gutter={16}>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <UploadOutlined style={{ fontSize: '48px', color: '#52c41a', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>批量导入评委</Text>
                <br />
                <Text type="secondary">从 Excel 文件导入评委数据</Text>
              </div>
              <Upload {...judgeUploadProps}>
                <Button 
                  type="primary" 
                  icon={<UploadOutlined />}
                  loading={uploading}
                  disabled={uploading}
                >
                  {uploading ? '导入中...' : '选择文件'}
                </Button>
              </Upload>
              {uploading && (
                <Progress 
                  percent={uploadProgress} 
                  size="small" 
                  style={{ marginTop: 8 }}
                />
              )}
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <UploadOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>批量导入筛选规则</Text>
                <br />
                <Text type="secondary">从 Excel 文件导入筛选规则</Text>
              </div>
              <Upload {...ruleUploadProps}>
                <Button 
                  type="primary" 
                  icon={<UploadOutlined />}
                  loading={uploading}
                  disabled={uploading}
                >
                  {uploading ? '导入中...' : '选择文件'}
                </Button>
              </Upload>
              {uploading && (
                <Progress 
                  percent={uploadProgress} 
                  size="small" 
                  style={{ marginTop: 8 }}
                />
              )}
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 数据导出 */}
      <Card title="数据导出" style={{ marginBottom: 16 }}>
        <Alert
          message="导出说明"
          description="可以导出当前系统中的评委数据、筛选规则和抽取结果到Excel文件，方便数据备份和分析。"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Row gutter={16}>
          <Col span={8}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <FileExcelOutlined style={{ fontSize: '48px', color: '#52c41a', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>导出评委数据</Text>
                <br />
                <Text type="secondary">导出所有评委信息到Excel</Text>
              </div>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleExportJudges}
              >
                导出评委
              </Button>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <FileExcelOutlined style={{ fontSize: '48px', color: '#1890ff', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>导出筛选规则</Text>
                <br />
                <Text type="secondary">导出所有筛选规则到Excel</Text>
              </div>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleExportRules}
              >
                导出规则
              </Button>
            </Card>
          </Col>
          <Col span={8}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <FileExcelOutlined style={{ fontSize: '48px', color: '#fa8c16', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>导出抽取结果</Text>
                <br />
                <Text type="secondary">导出所有抽取结果到Excel</Text>
              </div>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={handleExportResults}
              >
                导出结果
              </Button>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 数据管理 */}
      <Card title="数据管理">
        <Alert
          message="数据管理说明"
          description="可以生成模拟数据用于测试，或清空所有数据重新开始。请谨慎操作，清空数据后无法恢复。"
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Row gutter={16}>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <DatabaseOutlined style={{ fontSize: '48px', color: '#fa8c16', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>生成模拟数据</Text>
                <br />
                <Text type="secondary">生成测试用的评委和规则数据</Text>
              </div>
              <Button 
                type="primary" 
                icon={<ReloadOutlined />}
                loading={generating}
                onClick={handleGenerateData}
              >
                {generating ? '生成中...' : '生成数据'}
              </Button>
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" style={{ textAlign: 'center' }}>
              <ExclamationCircleOutlined style={{ fontSize: '48px', color: '#ff4d4f', marginBottom: 16 }} />
              <div style={{ marginBottom: 16 }}>
                <Text strong>清空所有数据</Text>
                <br />
                <Text type="secondary">删除所有评委、规则和结果数据</Text>
              </div>
              <Popconfirm
                title="确定清空所有数据吗？"
                description="此操作不可恢复，请谨慎操作！"
                onConfirm={handleClearData}
                okText="确定"
                cancelText="取消"
                okType="danger"
              >
                <Button 
                  danger 
                  icon={<DeleteOutlined />}
                  loading={clearing}
                >
                  {clearing ? '清空中...' : '清空数据'}
                </Button>
              </Popconfirm>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 导入结果模态框 */}
      <Modal
        title="导入结果"
        open={resultModalVisible}
        onCancel={() => {
          setResultModalVisible(false);
          setUploadResult(null);
        }}
        footer={[
          <Button key="close" onClick={() => {
            setResultModalVisible(false);
            setUploadResult(null);
          }}>
            关闭
          </Button>
        ]}
        width={600}
      >
        {uploadResult && (
          <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={12}>
                <Statistic
                  title="成功导入"
                  value={uploadResult.success_count}
                  valueStyle={{ color: '#3f8600' }}
                  suffix="条"
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="导入失败"
                  value={uploadResult.error_count}
                  valueStyle={{ color: '#cf1322' }}
                  suffix="条"
                />
              </Col>
            </Row>
            
            {uploadResult.errors.length > 0 && (
              <div>
                <Divider>错误详情</Divider>
                <div style={{ 
                  maxHeight: '200px', 
                  overflow: 'auto',
                  background: '#f5f5f5',
                  padding: '12px',
                  borderRadius: '6px'
                }}>
                  {uploadResult.errors.map((error, index) => (
                    <div key={index} style={{ marginBottom: '4px', color: '#cf1322' }}>
                      {index + 1}. {error}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DataPage;