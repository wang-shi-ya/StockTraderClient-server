const express = require('express');
const router = express.Router();
const adminService = require('../services/adminService');
const { adminAuthMiddleware } = require('../middleware/auth');
const { success, fail } = require('../utils/response');

// ---- Auth (no middleware) ----
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.json(fail('用户名和密码不能为空'));
    const result = await adminService.login(username, password);
    if (result.success) {
      res.json(success({ token: result.token, username: result.username, realName: result.realName }, '登录成功'));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.post('/register', async (req, res) => {
  try {
    const { username, password, realName, email, phone, inviteCode } = req.body;
    const result = await adminService.register(username, password, realName, email, phone, inviteCode);
    res.json(result.success ? success(null, result.message) : fail(result.message));
  } catch (err) {
    console.error('Admin register error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// ---- Protected routes ----
router.use(adminAuthMiddleware);

// Statistics
router.get('/statistics', async (req, res) => {
  try {
    const stats = await adminService.getStatistics();
    res.json(success(stats));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const data = await adminService.getDashboard();
    res.json(success(data));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// System Logs
router.get('/system-logs', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, operator, startDate, endDate } = req.query;
    const result = await adminService.getSystemLogs(parseInt(page), parseInt(pageSize), operator || '', startDate || '', endDate || '');
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.post('/system-logs', async (req, res) => {
  try {
    const { operator, operation_type, ip_address } = req.body;
    await adminService.addSystemLog(operator, operation_type, ip_address || '0.0.0.0');
    res.json(success(null));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// Companies
router.get('/companies', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, name, symbol, industry } = req.query;
    const result = await adminService.getCompanies(parseInt(page), parseInt(pageSize), name || '', symbol || '', industry || '');
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/companies/:id', async (req, res) => {
  try {
    const company = await adminService.getCompanyById(parseInt(req.params.id));
    if (!company) return res.json(fail('公司不存在'));
    res.json(success(company));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.post('/companies', async (req, res) => {
  try {
    const result = await adminService.addCompany(req.body);
    res.json(result.success ? success(null, '添加成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/companies/:id', async (req, res) => {
  try {
    const result = await adminService.updateCompany(parseInt(req.params.id), req.body);
    res.json(result.success ? success(null, '更新成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.delete('/companies/:id', async (req, res) => {
  try {
    await adminService.deleteCompany(parseInt(req.params.id));
    res.json(success(null, '删除成功'));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/industries', async (req, res) => {
  try {
    const industries = await adminService.getIndustries();
    res.json(success(industries));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// Stocks
router.get('/stocks', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, symbol, name } = req.query;
    const result = await adminService.getStocks(parseInt(page), parseInt(pageSize), symbol || '', name || '');
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/stocks/:id', async (req, res) => {
  try {
    const stock = await adminService.getStockById(parseInt(req.params.id));
    if (!stock) return res.json(fail('股票不存在'));
    res.json(success(stock));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.post('/stocks', async (req, res) => {
  try {
    const result = await adminService.addStock(req.body);
    res.json(result.success ? success(null, '添加成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/stocks/:id', async (req, res) => {
  try {
    const result = await adminService.updateStock(parseInt(req.params.id), req.body);
    res.json(result.success ? success(null, '更新成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.delete('/stocks/:id', async (req, res) => {
  try {
    await adminService.deleteStock(parseInt(req.params.id));
    res.json(success(null, '删除成功'));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// Users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, username, realName } = req.query;
    const result = await adminService.getUsers(parseInt(page), parseInt(pageSize), username || '', realName || '');
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/users/:id', async (req, res) => {
  try {
    const user = await adminService.getUserById(parseInt(req.params.id));
    if (!user) return res.json(fail('用户不存在'));
    res.json(success(user));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await adminService.updateUserStatus(parseInt(req.params.id), status);
    res.json(success(null, '状态更新成功'));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// Admins
router.get('/admins', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, username, realName } = req.query;
    const result = await adminService.getAdmins(parseInt(page), parseInt(pageSize), username || '', realName || '');
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/admins/:id', async (req, res) => {
  try {
    const admin = await adminService.getAdminById(parseInt(req.params.id));
    if (!admin) return res.json(fail('管理员不存在'));
    res.json(success(admin));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/profile', async (req, res) => {
  try {
    const username = req.query.username || req.user.username;
    const admin = await adminService.getAdminByUsername(username);
    if (!admin) return res.json(fail('管理员不存在'));
    res.json(success(admin));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/profile', async (req, res) => {
  try {
    const username = req.user.username;
    const result = await adminService.updateAdminProfile(username, req.body);
    res.json(result.success ? success(null, '个人信息已更新') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/change-password', async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const result = await adminService.changePassword(req.user.username, oldPassword, newPassword);
    if (result.success) {
      res.json(success(null, result.message));
    } else {
      res.json(fail(result.message));
    }
  } catch (err) {
    console.error('Admin change password error:', err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

// Announcements
router.get('/announcements', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, title, companyId } = req.query;
    const result = await adminService.getAnnouncements(
      parseInt(page), parseInt(pageSize), title || '', companyId ? parseInt(companyId) : null
    );
    res.json(success(result));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/announcements/:id', async (req, res) => {
  try {
    const ann = await adminService.getAnnouncementById(parseInt(req.params.id));
    if (!ann) return res.json(fail('公告不存在'));
    res.json(success(ann));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.post('/announcements', async (req, res) => {
  try {
    const result = await adminService.addAnnouncement(req.body);
    res.json(result.success ? success(null, '发布成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/announcements/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const result = await adminService.updateAnnouncementStatus(parseInt(req.params.id), status);
    res.json(result.success ? success(null, '状态更新成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.put('/announcements/:id', async (req, res) => {
  try {
    const result = await adminService.updateAnnouncement(parseInt(req.params.id), req.body);
    res.json(result.success ? success(null, '更新成功') : fail(result.message));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.delete('/announcements/:id', async (req, res) => {
  try {
    await adminService.deleteAnnouncement(parseInt(req.params.id));
    res.json(success(null, '删除成功'));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

router.get('/all-companies', async (req, res) => {
  try {
    const companies = await adminService.getAllCompanies();
    res.json(success(companies));
  } catch (err) {
    console.error(err);
    res.status(500).json(fail('服务器内部错误'));
  }
});

module.exports = router;
