import React, { useState } from 'react';
import type { MenuProps } from 'antd';
import {
  Layout,
  Menu,
  Breadcrumb,
  theme
} from 'antd';
import {
  TeamOutlined,
  SettingOutlined,
  UserSwitchOutlined,
  FileTextOutlined,
  DatabaseOutlined
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';

const { Header, Content, Footer, Sider } = Layout;

type MenuItem = Required<MenuProps>['items'][number];

interface MenuItemWithPath {
  key: string;
  icon: React.ReactNode;
  label: string;
  path: string;
}

function getItem(
  label: React.ReactNode,
  key: React.Key,
  icon?: React.ReactNode,
  children?: MenuItem[],
): MenuItem {
  return {
    key,
    icon,
    children,
    label,
  } as MenuItem;
}

const items: MenuItem[] = [
  getItem('评委管理', 'judges', <TeamOutlined />),
  getItem('筛选规则', 'rules', <SettingOutlined />),
  getItem('评委抽取', 'extract', <UserSwitchOutlined />),
  getItem('抽取结果', 'results', <FileTextOutlined />),
  getItem('数据管理', 'data', <DatabaseOutlined />),
];

const menuItems: MenuItemWithPath[] = [
  {
    key: 'judges',
    icon: <TeamOutlined />,
    label: '评委管理',
    path: '/judges'
  },
  {
    key: 'rules',
    icon: <SettingOutlined />,
    label: '筛选规则',
    path: '/rules'
  },
  {
    key: 'extract',
    icon: <UserSwitchOutlined />,
    label: '评委抽取',
    path: '/extract'
  },
  {
    key: 'results',
    icon: <FileTextOutlined />,
    label: '抽取结果',
    path: '/results'
  },
  {
    key: 'data',
    icon: <DatabaseOutlined />,
    label: '数据管理',
    path: '/data'
  }
];

const breadcrumbNameMap: Record<string, string> = {
  '/': '首页',
  '/judges': '评委管理',
  '/rules': '筛选规则',
  '/extract': '评委抽取',
  '/results': '抽取结果',
  '/data': '数据管理'
};

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();



  const getCurrentKey = () => {
    const currentPath = location.pathname;
    const item = menuItems.find(item => item.path === currentPath);
    return item ? item.key : 'judges';
  };

  const getBreadcrumbItems = () => {
    const pathSnippets = location.pathname.split('/').filter(i => i);
    const breadcrumbItems = [
      {
        title: '首页',
        onClick: () => navigate('/')
      }
    ];

    pathSnippets.forEach((snippet, index) => {
      const url = `/${pathSnippets.slice(0, index + 1).join('/')}`;
      const name = breadcrumbNameMap[url];
      if (name) {
        breadcrumbItems.push({
          title: name,
          onClick: index === pathSnippets.length - 1 ? undefined : () => navigate(url)
        });
      }
    });

    return breadcrumbItems;
  };

  const handleMenuClick = ({ key }: { key: string }) => {
    const item = menuItems.find((item: MenuItemWithPath) => item.key === key);
    if (item) {
      navigate(item.path);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', minWidth: '100vw'}}>
      <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
        <div className="demo-logo-vertical" style={{
          height: 32,
          margin: 16,
          background: 'rgba(255, 255, 255, 0.3)',
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold'
        }}>
          {!collapsed ? '评委抽取系统' : '评委'}
        </div>
        <Menu
          theme="dark"
          defaultSelectedKeys={[getCurrentKey()]}
          selectedKeys={[getCurrentKey()]}
          mode="inline"
          items={items}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: 0, background: colorBgContainer }} />
        <Content style={{ margin: '0 16px' }}>
          <Breadcrumb
            style={{ margin: '16px 0' }}
            items={getBreadcrumbItems()}
          />
          <div
            style={{
              padding: 24,
              minHeight: 360,
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Outlet />
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          专业评审评委抽取系统 ©{new Date().getFullYear()} Created by JudgePicker Team
        </Footer>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
