import type { Department, Category, User, Asset, Requisition, InventoryTask, InventoryItem } from '../types'

export const mockDepartments: Department[] = [
  { id: 'dept_1', name: '技术研发部', manager: '张伟' },
  { id: 'dept_2', name: '市场营销部', manager: '李娜' },
  { id: 'dept_3', name: '人力资源部', manager: '王芳' },
  { id: 'dept_4', name: '财务管理部', manager: '刘强' },
  { id: 'dept_5', name: '行政事务部', manager: '陈静' }
]

export const mockCategories: Category[] = [
  { id: 'cat_1', name: '电子设备', description: '电脑、笔记本、服务器等电子设备' },
  { id: 'cat_2', name: '办公家具', description: '办公桌、椅子、文件柜等' },
  { id: 'cat_3', name: '车辆', description: '公务用车' },
  { id: 'cat_4', name: '办公设备', description: '打印机、复印机、投影仪等' },
  { id: 'cat_5', name: '房屋建筑', description: '办公场所等固定资产' }
]

export const mockUsers: User[] = [
  { id: 'usr_1', name: '管理员', departmentId: 'dept_5', role: 'ADMIN', email: 'admin@company.com', phone: '13800138000' },
  { id: 'usr_2', name: '张伟', departmentId: 'dept_1', role: 'MANAGER', email: 'zhangwei@company.com', phone: '13800138001' },
  { id: 'usr_3', name: '李娜', departmentId: 'dept_2', role: 'MANAGER', email: 'lina@company.com', phone: '13800138002' },
  { id: 'usr_4', name: '王芳', departmentId: 'dept_3', role: 'MANAGER', email: 'wangfang@company.com', phone: '13800138003' },
  { id: 'usr_5', name: '刘强', departmentId: 'dept_4', role: 'MANAGER', email: 'liuqiang@company.com', phone: '13800138004' },
  { id: 'usr_6', name: '陈明', departmentId: 'dept_1', role: 'EMPLOYEE', email: 'chenming@company.com', phone: '13800138005' },
  { id: 'usr_7', name: '赵丽', departmentId: 'dept_1', role: 'EMPLOYEE', email: 'zhaoli@company.com', phone: '13800138006' },
  { id: 'usr_8', name: '孙强', departmentId: 'dept_2', role: 'EMPLOYEE', email: 'sunqiang@company.com', phone: '13800138007' },
  { id: 'usr_9', name: '周敏', departmentId: 'dept_3', role: 'EMPLOYEE', email: 'zhoumin@company.com', phone: '13800138008' },
  { id: 'usr_10', name: '吴涛', departmentId: 'dept_4', role: 'EMPLOYEE', email: 'wutao@company.com', phone: '13800138009' }
]

export const mockAssets: Asset[] = [
  {
    id: 'ast_1', name: 'ThinkPad X1 Carbon笔记本电脑', code: 'PC-2024-001',
    purchaseDate: '2024-01-15', price: 12999, location: '研发区A-101',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '陈明',
    status: 'IN_USE', specModel: 'X1 Carbon Gen 11',
    description: '研发部开发用笔记本', createdAt: '2024-01-20', updatedAt: '2024-03-10'
  },
  {
    id: 'ast_2', name: 'MacBook Pro 16寸', code: 'PC-2024-002',
    purchaseDate: '2024-02-10', price: 19999, location: '研发区A-102',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '赵丽',
    status: 'IN_STOCK', specModel: 'M3 Pro',
    description: '设计用高性能笔记本', createdAt: '2024-02-15', updatedAt: '2024-02-15'
  },
  {
    id: 'ast_3', name: 'Dell U2723QE显示器', code: 'MON-2024-001',
    purchaseDate: '2024-01-20', price: 4599, location: '研发区A-101',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '陈明',
    status: 'IN_USE', specModel: 'U2723QE 4K',
    description: '4K IPS显示器', createdAt: '2024-01-25', updatedAt: '2024-03-10'
  },
  {
    id: 'ast_4', name: '人体工学办公椅', code: 'CHR-2024-001',
    purchaseDate: '2024-03-01', price: 2899, location: '研发区A-101',
    departmentId: 'dept_1', categoryId: 'cat_2', custodian: '张伟',
    status: 'IN_STOCK', specModel: 'Herman Miller Aeron',
    description: '高端人体工学椅', createdAt: '2024-03-05', updatedAt: '2024-03-05'
  },
  {
    id: 'ast_5', name: 'HP LaserJet打印机', code: 'PRT-2024-001',
    purchaseDate: '2024-01-10', price: 3299, location: '市场部办公区',
    departmentId: 'dept_2', categoryId: 'cat_4', custodian: '孙强',
    status: 'IN_USE', specModel: 'LaserJet Pro M404dn',
    description: '黑白激光打印机', createdAt: '2024-01-12', updatedAt: '2024-02-28'
  },
  {
    id: 'ast_6', name: '升降办公桌', code: 'DSK-2024-001',
    purchaseDate: '2024-02-05', price: 3599, location: '市场部办公区',
    departmentId: 'dept_2', categoryId: 'cat_2', custodian: '李娜',
    status: 'IN_STOCK', specModel: '北弧升降桌',
    description: '电动升降办公桌', createdAt: '2024-02-08', updatedAt: '2024-02-08'
  },
  {
    id: 'ast_7', name: 'Epson投影仪', code: 'PRJ-2024-001',
    purchaseDate: '2023-12-15', price: 8999, location: '会议室A',
    departmentId: 'dept_3', categoryId: 'cat_4', custodian: '周敏',
    status: 'IN_STOCK', specModel: 'CB-2265U',
    description: '会议室用高清投影仪', createdAt: '2023-12-20', updatedAt: '2023-12-20'
  },
  {
    id: 'ast_8', name: 'iPad Pro 12.9', code: 'TAB-2024-001',
    purchaseDate: '2024-03-15', price: 8999, location: '财务部办公区',
    departmentId: 'dept_4', categoryId: 'cat_1', custodian: '吴涛',
    status: 'IN_USE', specModel: 'M2 256GB',
    description: '财务展示用平板电脑', createdAt: '2024-03-20', updatedAt: '2024-04-01'
  },
  {
    id: 'ast_9', name: '服务器机柜', code: 'SRV-2024-001',
    purchaseDate: '2023-10-10', price: 15000, location: '机房',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '张伟',
    status: 'IN_STOCK', specModel: '42U标准机柜',
    description: 'IDC服务器机柜', createdAt: '2023-10-15', updatedAt: '2023-10-15'
  },
  {
    id: 'ast_10', name: '大众帕萨特公务车', code: 'CAR-2023-001',
    purchaseDate: '2023-06-01', price: 235000, location: '地下停车场',
    departmentId: 'dept_5', categoryId: 'cat_3', custodian: '陈静',
    status: 'IN_USE', specModel: '330TSI 豪华版',
    description: '公务出行用轿车', createdAt: '2023-06-10', updatedAt: '2024-01-15'
  },
  {
    id: 'ast_11', name: '文件柜', code: 'CAB-2024-001',
    purchaseDate: '2024-01-05', price: 899, location: '人力资源部',
    departmentId: 'dept_3', categoryId: 'cat_2', custodian: '王芳',
    status: 'IN_STOCK', specModel: '4层钢制文件柜',
    description: '存放人事档案', createdAt: '2024-01-08', updatedAt: '2024-01-08'
  },
  {
    id: 'ast_12', name: '联想ThinkCentre台式机', code: 'PC-2023-008',
    purchaseDate: '2023-11-20', price: 6999, location: '财务部办公区',
    departmentId: 'dept_4', categoryId: 'cat_1', custodian: '刘强',
    status: 'REPAIRING', specModel: 'M90a Gen 3',
    description: '财务办公台式机，硬盘损坏维修中', createdAt: '2023-11-25', updatedAt: '2024-04-10'
  },
  {
    id: 'ast_13', name: '碎纸机', code: 'SHD-2023-001',
    purchaseDate: '2022-08-15', price: 1599, location: '行政部',
    departmentId: 'dept_5', categoryId: 'cat_4', custodian: '陈静',
    status: 'SCRAPPED', specModel: '科密C-838T',
    description: '已报废，电机损坏', createdAt: '2022-08-20', updatedAt: '2024-02-01'
  },
  {
    id: 'ast_14', name: '罗技MX Master 3S鼠标', code: 'MOU-2024-001',
    purchaseDate: '2024-04-01', price: 799, location: '研发区A-103',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '赵丽',
    status: 'IN_STOCK', specModel: 'MX Master 3S',
    description: '高端办公鼠标', createdAt: '2024-04-05', updatedAt: '2024-04-05'
  },
  {
    id: 'ast_15', name: '戴尔PowerEdge服务器', code: 'SRV-2024-002',
    purchaseDate: '2024-03-01', price: 58000, location: '机房',
    departmentId: 'dept_1', categoryId: 'cat_1', custodian: '张伟',
    status: 'IN_USE', specModel: 'R750xs',
    description: '数据库服务器', createdAt: '2024-03-05', updatedAt: '2024-03-20'
  }
]

export const mockRequisitions: Requisition[] = [
  {
    id: 'req_1', assetId: 'ast_1', applicantId: 'usr_6', approverId: 'usr_2',
    purpose: '新项目开发需要高性能笔记本', expectedReturnDate: '2024-12-31',
    status: 'APPROVED', applyTime: '2024-03-05T10:00:00', approveTime: '2024-03-10T09:30:00'
  },
  {
    id: 'req_2', assetId: 'ast_3', applicantId: 'usr_6', approverId: 'usr_2',
    purpose: '配合笔记本进行开发工作', expectedReturnDate: '2024-12-31',
    status: 'APPROVED', applyTime: '2024-03-05T10:05:00', approveTime: '2024-03-10T09:35:00'
  },
  {
    id: 'req_3', assetId: 'ast_5', applicantId: 'usr_8', approverId: 'usr_3',
    purpose: '市场部文档打印', expectedReturnDate: '2024-06-30',
    status: 'APPROVED', applyTime: '2024-02-25T14:00:00', approveTime: '2024-02-28T11:00:00'
  },
  {
    id: 'req_4', assetId: 'ast_8', applicantId: 'usr_10', approverId: 'usr_5',
    purpose: '外出见客户做财务演示', expectedReturnDate: '2024-05-01',
    status: 'RETURNED', applyTime: '2024-04-01T09:00:00', approveTime: '2024-04-01T14:00:00',
    actualReturnDate: '2024-04-28T17:00:00', returnRemark: '设备完好归还'
  },
  {
    id: 'req_5', assetId: 'ast_10', applicantId: 'usr_3', approverId: 'usr_1',
    purpose: '部门团建出行', expectedReturnDate: '2024-04-16',
    status: 'RETURNED', applyTime: '2024-04-10T08:00:00', approveTime: '2024-04-10T09:30:00',
    actualReturnDate: '2024-04-15T18:30:00', returnRemark: '已加油，车辆状态良好'
  },
  {
    id: 'req_6', assetId: 'ast_15', applicantId: 'usr_2', approverId: 'usr_1',
    purpose: '部署新版业务系统', expectedReturnDate: '长期使用',
    status: 'APPROVED', applyTime: '2024-03-15T10:00:00', approveTime: '2024-03-20T10:00:00'
  },
  {
    id: 'req_7', assetId: 'ast_2', applicantId: 'usr_7',
    purpose: 'UI设计工作需要', expectedReturnDate: '2024-10-01',
    status: 'PENDING', applyTime: '2024-06-15T16:00:00'
  },
  {
    id: 'req_8', assetId: 'ast_6', applicantId: 'usr_8', approverId: 'usr_3',
    purpose: '改善办公环境', expectedReturnDate: '2024-08-01',
    status: 'REJECTED', applyTime: '2024-05-10T11:00:00', approveTime: '2024-05-12T09:00:00',
    rejectReason: '现有办公桌仍可正常使用，暂不批准更换'
  }
]

export const mockInventoryTasks: InventoryTask[] = [
  {
    id: 'inv_1', taskName: '2024年Q1技术研发部资产盘点', scopeType: 'DEPARTMENT', scopeValue: 'dept_1',
    createdBy: 'usr_1', inventoryClerk: 'usr_2', deadline: '2024-04-15',
    status: 'COMPLETED', createdAt: '2024-04-01T09:00:00', completedAt: '2024-04-12T17:00:00'
  },
  {
    id: 'inv_2', taskName: '2024年Q1电子设备类资产盘点', scopeType: 'CATEGORY', scopeValue: 'cat_1',
    createdBy: 'usr_1', inventoryClerk: 'usr_1', deadline: '2024-04-30',
    status: 'IN_PROGRESS', createdAt: '2024-04-20T10:00:00'
  },
  {
    id: 'inv_3', taskName: '2024年Q2全公司资产盘点', scopeType: 'DEPARTMENT', scopeValue: 'all',
    createdBy: 'usr_1', inventoryClerk: 'usr_1', deadline: '2024-07-15',
    status: 'DRAFT', createdAt: '2024-06-10T14:00:00'
  }
]

export const mockInventoryItems: InventoryItem[] = [
  { id: 'inv_itm_1', taskId: 'inv_1', assetId: 'ast_1', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_2', taskId: 'inv_1', assetId: 'ast_2', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_3', taskId: 'inv_1', assetId: 'ast_3', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_4', taskId: 'inv_1', assetId: 'ast_4', bookQuantity: 1, actualQuantity: 0, differenceReason: '已申请报废待处理', status: 'CHECKED' },
  { id: 'inv_itm_5', taskId: 'inv_1', assetId: 'ast_9', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_6', taskId: 'inv_1', assetId: 'ast_14', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_7', taskId: 'inv_1', assetId: 'ast_15', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_8', taskId: 'inv_2', assetId: 'ast_1', bookQuantity: 1, actualQuantity: 1, status: 'CHECKED' },
  { id: 'inv_itm_9', taskId: 'inv_2', assetId: 'ast_2', bookQuantity: 1, status: 'PENDING' },
  { id: 'inv_itm_10', taskId: 'inv_2', assetId: 'ast_3', bookQuantity: 1, status: 'PENDING' },
  { id: 'inv_itm_11', taskId: 'inv_2', assetId: 'ast_8', bookQuantity: 1, status: 'PENDING' },
  { id: 'inv_itm_12', taskId: 'inv_2', assetId: 'ast_12', bookQuantity: 1, status: 'PENDING' },
  { id: 'inv_itm_13', taskId: 'inv_2', assetId: 'ast_14', bookQuantity: 1, status: 'PENDING' },
  { id: 'inv_itm_14', taskId: 'inv_2', assetId: 'ast_15', bookQuantity: 1, status: 'PENDING' }
]
