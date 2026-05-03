/*
 Navicat Premium Data Transfer

 Source Server         : 1111
 Source Server Type    : MySQL
 Source Server Version : 90000 (9.0.0)
 Source Host           : localhost:3306
 Source Schema         : stock_trader

 Target Server Type    : MySQL
 Target Server Version : 90000 (9.0.0)
 File Encoding         : 65001

 Date: 30/04/2026 20:56:39
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for account_balances
-- ----------------------------
DROP TABLE IF EXISTS `account_balances`;
CREATE TABLE `account_balances`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `available_cash` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '可用资金',
  `frozen_cash` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '冻结资金',
  `total_deposited` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '累计充值',
  `total_withdrawn` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '累计提现',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `user_id`(`user_id` ASC) USING BTREE,
  CONSTRAINT `account_balances_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 91 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '用户资金账户' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of account_balances
-- ----------------------------
INSERT INTO `account_balances` VALUES (1, 4, 100000.00, 0.00, 100000.00, 0.00, '2026-04-30 15:18:24');
INSERT INTO `account_balances` VALUES (2, 5, 100000.00, 0.00, 101000.00, 1000.00, '2026-04-30 15:28:13');
INSERT INTO `account_balances` VALUES (3, 2, 100000.00, 0.00, 100000.00, 0.00, '2026-04-30 15:18:24');

-- ----------------------------
-- Table structure for admin
-- ----------------------------
DROP TABLE IF EXISTS `admin`;
CREATE TABLE `admin`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `salt` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `real_name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `gender` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `email` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `phone` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `last_login_time` timestamp NULL DEFAULT NULL,
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '正常',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `admin_username`(`username` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 3 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = DYNAMIC;

-- ----------------------------
-- Records of admin
-- ----------------------------
INSERT INTO `admin` VALUES (1, 'admin', '66aca3af5ade1e43dedb26beb77ea0d3dca75b0f096ba20c462898347893af46', '1d99c05ce36948309f49e428a36787b6', '2025-11-04 21:23:34', '系统管理员', '男', 'admin@example.com', '1111111111', '2026-04-30 20:54:30', '正常');
INSERT INTO `admin` VALUES (2, 'admin2', '35755745b556bf308e1b59dfe56c320807347488d5e81f9d4f1f170358d42e04', '12fe3b26-de62-418f-ba80-db6408419fd8', '2026-04-29 22:26:33', 'jjj', NULL, 'jjj@jjj.com', '', '2026-04-29 22:26:56', '正常');

-- ----------------------------
-- Table structure for announcement_images
-- ----------------------------
DROP TABLE IF EXISTS `announcement_images`;
CREATE TABLE `announcement_images`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `announcement_id` int NOT NULL,
  `filename` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '',
  `mime_type` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'image/png',
  `image_data` longblob NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_announcement_id`(`announcement_id` ASC) USING BTREE,
  CONSTRAINT `announcement_images_ibfk_1` FOREIGN KEY (`announcement_id`) REFERENCES `announcements` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 1 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of announcement_images
-- ----------------------------

-- ----------------------------
-- Table structure for announcements
-- ----------------------------
DROP TABLE IF EXISTS `announcements`;
CREATE TABLE `announcements`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `title` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `content` text CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `images` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL,
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '已发布',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_company_id`(`company_id` ASC) USING BTREE,
  INDEX `idx_created_at`(`created_at` ASC) USING BTREE,
  CONSTRAINT `fk_announcement_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 61 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = DYNAMIC;

-- ----------------------------
-- Records of announcements
-- ----------------------------
INSERT INTO `announcements` VALUES (2, 1, '1', '老资历来的', '', '已发布', '2026-04-26 19:34:57', '2026-04-30 20:50:39');
INSERT INTO `announcements` VALUES (5, 13, '1', '1', '', '已发布', '2026-04-26 20:27:23', '2026-04-30 20:50:39');
INSERT INTO `announcements` VALUES (6, 1, '1111', '1111', '', '已发布', '2026-04-27 14:24:58', '2026-04-30 20:50:39');
INSERT INTO `announcements` VALUES (7, 1, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:49:02');
INSERT INTO `announcements` VALUES (8, 60, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (9, 2, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (10, 61, '对外投资公告', '拟以3亿元投资新生产基地。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (11, 4, '回购进展', '已累计回购2,000万股。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (12, 5, '政府补助公告', '收到政府补助共计2,800万元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (13, 6, '高管变动', '独立董事辞职公告。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (14, 7, '季度报告', '三季度营收128.6亿同比增长15.3%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (15, 8, '增资扩股', '子公司引入战略投资者增资5亿。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (16, 64, '战略合作', '签署新能源战略合作协议。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (17, 3, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (18, 9, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (19, 10, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (20, 11, '对外投资公告', '拟以3亿元投资新生产基地。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (21, 63, '回购进展', '已累计回购2,000万股。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (22, 12, '政府补助公告', '收到政府补助共计2,800万元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (23, 13, '高管变动', '独立董事辞职公告。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (24, 62, '季度报告', '三季度营收128.6亿同比增长15.3%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:09');
INSERT INTO `announcements` VALUES (25, 14, '增资扩股', '子公司引入战略投资者增资5亿。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (26, 15, '战略合作', '签署新能源战略合作协议。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (27, 16, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (28, 17, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (29, 18, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (30, 19, '对外投资公告', '拟以3亿元投资新生产基地。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (31, 20, '回购进展', '已累计回购2,000万股。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (32, 21, '政府补助公告', '收到政府补助共计2,800万元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (33, 22, '高管变动', '独立董事辞职公告。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (34, 23, '季度报告', '三季度营收128.6亿同比增长15.3%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (35, 24, '增资扩股', '子公司引入战略投资者增资5亿。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (36, 25, '战略合作', '签署新能源战略合作协议。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (37, 26, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (38, 27, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (39, 28, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (40, 29, '对外投资公告', '拟以3亿元投资新生产基地。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (41, 30, '回购进展', '已累计回购2,000万股。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (42, 31, '政府补助公告', '收到政府补助共计2,800万元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:20');
INSERT INTO `announcements` VALUES (43, 32, '高管变动', '独立董事辞职公告。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (44, 33, '季度报告', '三季度营收128.6亿同比增长15.3%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (45, 34, '增资扩股', '子公司引入战略投资者增资5亿。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (46, 35, '战略合作', '签署新能源战略合作协议。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (47, 36, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (48, 37, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (49, 38, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (50, 39, '对外投资公告', '拟以3亿元投资新生产基地。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (51, 40, '回购进展', '已累计回购2,000万股。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (52, 41, '政府补助公告', '收到政府补助共计2,800万元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (53, 42, '高管变动', '独立董事辞职公告。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (54, 43, '季度报告', '三季度营收128.6亿同比增长15.3%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (55, 44, '增资扩股', '子公司引入战略投资者增资5亿。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (56, 45, '战略合作', '签署新能源战略合作协议。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (57, 46, '业绩预告', '预计净利润同比增长20%-30%。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (58, 47, '中标公告', '中标金额约15.8亿元。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (59, 59, '股东大会通知', '定于2026年3月召开股东大会。', '', '已发布', '2026-04-30 20:22:01', '2026-04-30 20:50:25');
INSERT INTO `announcements` VALUES (60, 1, '111111', '老资历来的', NULL, '已发布', '2026-04-30 20:55:03', '2026-04-30 20:55:03');

-- ----------------------------
-- Table structure for companies
-- ----------------------------
DROP TABLE IF EXISTS `companies`;
CREATE TABLE `companies`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `industry` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `sector` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `total_shares` double NOT NULL DEFAULT 0,
  `circulating_shares` double NOT NULL DEFAULT 0,
  `market_cap` double NOT NULL DEFAULT 0,
  `circulating_cap` double NOT NULL DEFAULT 0,
  `pe` double NULL DEFAULT NULL,
  `pb` double NULL DEFAULT NULL,
  `roe` double NULL DEFAULT NULL,
  `revenue` double NULL DEFAULT NULL,
  `net_profit` double NULL DEFAULT NULL,
  `report_date` datetime NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `symbol`(`symbol` ASC) USING BTREE,
  INDEX `idx_symbol`(`symbol` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 66 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of companies
-- ----------------------------
INSERT INTO `companies` VALUES (1, '000001', '平安银行', '金融', '银行', 7125266, 5700212.800000001, 142505320, 114004256.00000001, 26, 4, 0.14, 4849075, 837077, '2025-10-03 12:44:52', '2026-04-25 20:11:35');
INSERT INTO `companies` VALUES (2, '000002', '万科A', '房地产', '房地产开发', 8598143, 6878514.4, 171962860, 137570288, 19, 4, 0.09, 1525220, 173391, '2025-10-03 14:02:58', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (3, '600000', '浦东银行', '银行', '金融', 2206964, 1765571.2000000002, 44139280, 35311424, 18, 2, 0.09, 7538294, 754176, '2025-10-03 14:03:00', '2026-04-28 11:36:51');
INSERT INTO `companies` VALUES (4, '000333', '美的集团', '制造业', '家电', 702854, 702854, 56428320, 56428320, 15, 3, 0.22, 3458976, 344567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (5, '000338', '潍柴动力', '制造业', '汽车零部件', 872309, 872309, 15671562, 15671562, 12, 2, 0.11, 2034567, 198234, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (6, '000651', '格力电器', '制造业', '家电', 601573, 601573, 36194406, 36194406, 8, 2, 0.26, 2156789, 285467, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (7, '000858', '五粮液', '食品饮料', '白酒', 388161, 388161, 125693248, 125693248, 22, 5, 0.19, 8912345, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (8, '000895', '双汇发展', '食品饮料', '肉类加工', 146752, 146752, 9876543, 9876543, 18, 4, 0.15, 7654321, 567890, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (9, '600009', '上海机场', '交通运输', '机场', 192696, 192696, 13578245, 13578245, 25, 3, 0.08, 1234567, 456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (10, '600016', '民生银行', '金融', '银行', 4378235, 3502588, 52538778, 42031022, 15, 1, 0.06, 18902345, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (11, '600028', '中国石化', '能源', '石油化工', 12107121, 9554374, 89012345, 70348756, 10, 1, 0.07, 45678901, 7890123, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (12, '600030', '中信证券', '金融', '证券', 1292676, 1292676, 45678901, 45678901, 20, 2, 0.09, 8765432, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (13, '600031', '三一重工', '制造业', '工程机械', 849725, 849725, 34567890, 34567890, 16, 3, 0.12, 12345678, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (14, '600036', '招商银行', '金融', '银行', 252201, 252201, 98765432, 98765432, 12, 2, 0.16, 34567890, 5678901, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (15, '600050', '中国联通', '通信', '电信运营', 3099591, 3099591, 25678901, 25678901, 25, 1, 0.04, 34567890, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (16, '600104', '上汽集团', '汽车', '汽车整车', 1168302, 1168302, 34567890, 34567890, 10, 1, 0.08, 89012345, 3456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (17, '600276', '恒瑞医药', '医药生物', '化学制药', 636538, 636538, 56789012, 56789012, 65, 8, 0.18, 2345678, 456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (18, '600309', '万华化学', '化工', '化学制品', 313974, 313974, 45678901, 45678901, 18, 4, 0.22, 2345678, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (19, '600519', '贵州茅台', '食品饮料', '白酒', 125619, 125619, 256789012, 256789012, 35, 12, 0.32, 12345678, 56789012, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (20, '600585', '海螺水泥', '建筑材料', '水泥制造', 529999, 529999, 34567890, 34567890, 8, 1, 0.14, 1234567, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (21, '600690', '海尔智家', '制造业', '家电', 943874, 943874, 34567890, 34567890, 14, 2, 0.18, 45678901, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (22, '600887', '伊利股份', '食品饮料', '乳制品', 639862, 639862, 34567890, 34567890, 20, 4, 0.22, 12345678, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (23, '600900', '长江电力', '公用事业', '电力', 2274289, 2274289, 78901234, 78901234, 18, 2, 0.16, 8765432, 3456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (24, '601006', '大秦铁路', '交通运输', '铁路运输', 1486753, 1486753, 12345678, 12345678, 12, 1, 0.14, 8765432, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (25, '601012', '隆基绿能', '电气设备', '光伏设备', 381523, 381523, 34567890, 34567890, 25, 5, 0.19, 8765432, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (26, '601018', '宁波港', '交通运输', '港口', 193187, 193187, 8765432, 8765432, 15, 1, 0.1, 3456789, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (27, '601088', '中国神华', '能源', '煤炭开采', 1986898, 1986898, 56789012, 56789012, 10, 1, 0.15, 34567890, 4567890, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (28, '601166', '兴业银行', '金融', '银行', 2077419, 1661935, 45678901, 36543121, 14, 1, 0.12, 23456789, 3456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (29, '601186', '中国铁建', '建筑装饰', '铁路建设', 1357954, 1357954, 12345678, 12345678, 8, 1, 0.1, 123456789, 3456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (30, '601229', '上海银行', '金融', '银行', 142088, 142088, 12345678, 12345678, 16, 1, 0.11, 8765432, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (31, '601288', '农业银行', '金融', '银行', 3247941, 2940559, 34567890, 31278928, 6, 1, 0.12, 89012345, 4567890, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (32, '601318', '中国平安', '金融', '保险', 1828024, 979652, 123456789, 67890123, 12, 2, 0.16, 234567890, 12345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (33, '601328', '交通银行', '金融', '银行', 742627, 742627, 45678901, 45678901, 7, 1, 0.1, 78901234, 3456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (34, '601398', '工商银行', '金融', '银行', 3564067, 3001652, 234567890, 197208524, 6, 1, 0.12, 123456789, 34567890, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (35, '601628', '中国人寿', '金融', '保险', 283118, 283118, 56789012, 56789012, 25, 3, 0.08, 8765432, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (36, '601668', '中国建筑', '建筑装饰', '房屋建设', 4198516, 4198516, 34567890, 34567890, 7, 1, 0.14, 234567890, 45678901, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (37, '601688', '华泰证券', '金融', '证券', 907665, 907665, 34567890, 34567890, 18, 2, 0.08, 5678901, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (38, '601766', '中国中车', '高端装备', '轨道交通', 286998, 286998, 12345678, 12345678, 15, 2, 0.09, 2345678, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (39, '601818', '光大银行', '金融', '银行', 540124, 540124, 23456789, 23456789, 8, 1, 0.09, 12345678, 2345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (40, '601857', '中国石油', '能源', '石油开采', 1830210, 1615719, 123456789, 109227891, 12, 1, 0.08, 345678901, 12345678, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (41, '601888', '中国中免', '商贸零售', '免税零售', 195200, 195200, 56789012, 56789012, 28, 6, 0.22, 8765432, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (42, '601989', '中国重工', '国防军工', '船舶制造', 228023, 228023, 8765432, 8765432, 45, 2, 0.02, 5678901, 123456, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (43, '603259', '药明康德', '医药生物', '医疗服务', 292018, 292018, 45678901, 45678901, 35, 6, 0.16, 4567890, 1234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (44, '603288', '海天味业', '食品饮料', '调味品', 423675, 423675, 56789012, 56789012, 45, 12, 0.26, 2345678, 678901, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (45, '603501', '韦尔股份', '电子', '半导体', 118868, 118868, 34567890, 34567890, 55, 8, 0.12, 3456789, 456789, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (46, '603799', '华友钴业', '有色金属', '钴镍', 120568, 120568, 12345678, 12345678, 35, 5, 0.08, 876543, 123456, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (47, '603986', '兆易创新', '电子', '半导体', 33532, 33532, 34567890, 34567890, 65, 10, 0.15, 876543, 234567, '2025-10-03 00:00:00', '2026-04-25 17:39:38');
INSERT INTO `companies` VALUES (59, '平安', '公司平安', '金融', '银行', 1555173, 1244138.4000000001, 31103460, 24882768.000000004, 11, 3, 0.12, 7529863, 448468, '2026-03-27 13:53:58', '2026-04-26 21:53:57');
INSERT INTO `companies` VALUES (60, '000001 ', '公司000001 ', '金融', '银行', 1430907, 1144725.6, 28618140, 22894512, 28, 3, 0.1, 6052724, 973617, '2026-03-27 13:54:26', '2026-04-26 21:54:25');
INSERT INTO `companies` VALUES (61, '00002', '公司00002', '金融', '银行', 1181211, 944968.8, 23624220, 18899376, 22, 3, 0.06, 5860690, 770639, '2026-03-27 13:54:29', '2026-04-26 21:54:29');
INSERT INTO `companies` VALUES (62, '600031 ', '公司600031 ', '金融', '银行', 7493298, 5994638.4, 149865960, 119892768, 21, 2, 0.1, 2993033, 587171, '2026-03-27 13:55:33', '2026-04-26 21:55:32');
INSERT INTO `companies` VALUES (63, '60003', '公司60003', '金融', '银行', 1127951, 902360.8, 22559020, 18047216, 11, 2, 0.19, 3526833, 754930, '2026-03-27 13:55:33', '2026-04-26 21:55:33');
INSERT INTO `companies` VALUES (64, '6000', '公司6000', '金融', '银行', 6657594, 5326075.2, 133151880, 106521504, 14, 3, 0.16, 8982000, 295265, '2026-03-27 13:55:33', '2026-04-26 21:55:33');

-- ----------------------------
-- Table structure for orders
-- ----------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `side` varchar(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `quantity` int NOT NULL,
  `price` double NOT NULL,
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `order_id`(`order_id` ASC) USING BTREE,
  INDEX `idx_user`(`username` ASC) USING BTREE,
  INDEX `idx_symbol`(`symbol` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 129 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of orders
-- ----------------------------
INSERT INTO `orders` VALUES (126, '8191CE4E', 'wsy', '000001', '买入', 100, 10, 'Filled', '2026-04-30 17:35:26');
INSERT INTO `orders` VALUES (127, '267B8778', 'wsy', '000001', '买入', 100, 10, 'Filled', '2026-04-30 17:35:28');
INSERT INTO `orders` VALUES (128, 'E3139414', 'wsy', '000001', '买入', 100, 10, 'Filled', '2026-04-30 17:36:28');

-- ----------------------------
-- Table structure for positions
-- ----------------------------
DROP TABLE IF EXISTS `positions`;
CREATE TABLE `positions`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `quantity` bigint NOT NULL DEFAULT 0,
  `avg_price` double NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uniq_user_symbol`(`username` ASC, `symbol` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 14 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of positions
-- ----------------------------
INSERT INTO `positions` VALUES (12, 'wsy', '000001', 1100, 11.76);
INSERT INTO `positions` VALUES (13, 'wsy', '000333', 100, 51.27900000000001);

-- ----------------------------
-- Table structure for stocks
-- ----------------------------
DROP TABLE IF EXISTS `stocks`;
CREATE TABLE `stocks`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `name` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `symbol`(`symbol` ASC) USING BTREE,
  INDEX `idx_symbol`(`symbol` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 95 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of stocks
-- ----------------------------
INSERT INTO `stocks` VALUES (1, '000001', '平安银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (49, '000002', '万科A', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (50, '000333', '美的集团', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (51, '000338', '潍柴动力', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (52, '000651', '格力电器', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (53, '000858', '五粮液', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (54, '000895', '双汇发展', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (55, '600000', '浦发银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (56, '600009', '上海机场', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (57, '600016', '民生银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (58, '600028', '中国石化', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (59, '600030', '中信证券', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (60, '600031', '三一重工', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (61, '600036', '招商银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (62, '600050', '中国联通', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (63, '600104', '上汽集团', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (64, '600276', '恒瑞医药', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (65, '600309', '万华化学', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (66, '600519', '贵州茅台', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (67, '600585', '海螺水泥', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (68, '600690', '海尔智家', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (69, '600887', '伊利股份', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (70, '600900', '长江电力', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (71, '601006', '大秦铁路', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (72, '601012', '隆基绿能', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (73, '601018', '宁波港', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (74, '601088', '中国神华', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (75, '601166', '兴业银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (76, '601186', '中国铁建', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (77, '601229', '上海银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (78, '601288', '农业银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (79, '601318', '中国平安', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (80, '601328', '交通银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (81, '601398', '工商银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (82, '601628', '中国人寿', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (83, '601668', '中国建筑', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (84, '601688', '华泰证券', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (85, '601766', '中国中车', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (86, '601818', '光大银行', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (87, '601857', '中国石油', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (88, '601888', '中国中免', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (89, '601989', '中国重工', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (90, '603259', '药明康德', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (91, '603288', '海天味业', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (92, '603501', '韦尔股份', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (93, '603799', '华友钴业', '2026-04-25 17:33:24');
INSERT INTO `stocks` VALUES (94, '603986', '兆易创新', '2026-04-25 17:33:24');

-- ----------------------------
-- Table structure for system_logs
-- ----------------------------
DROP TABLE IF EXISTS `system_logs`;
CREATE TABLE `system_logs`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `operator` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `operation_type` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `operation_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `ip_address` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_operator`(`operator` ASC) USING BTREE,
  INDEX `idx_operation_time`(`operation_time` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 89 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = DYNAMIC;

-- ----------------------------
-- Records of system_logs
-- ----------------------------
INSERT INTO `system_logs` VALUES (1, 'admin', '新增公司 - 1', '2026-04-27 20:12:06', '');
INSERT INTO `system_logs` VALUES (2, 'admin', '解冻用户', '2026-04-27 20:15:24', '');
INSERT INTO `system_logs` VALUES (3, 'admin', '删除公司 - 1', '2026-04-27 20:19:49', '192.168.16.1');
INSERT INTO `system_logs` VALUES (4, 'admin', '管理员登录', '2026-04-27 20:26:06', '192.168.16.1');
INSERT INTO `system_logs` VALUES (5, 'admin', '管理员登录', '2026-04-27 21:08:26', '192.168.16.1');
INSERT INTO `system_logs` VALUES (6, 'admin', '管理员登录', '2026-04-27 21:11:28', '192.168.16.1');
INSERT INTO `system_logs` VALUES (7, 'admin', '管理员登录', '2026-04-27 22:02:16', '192.168.16.1');
INSERT INTO `system_logs` VALUES (8, 'wsy', '用户登录', '2026-04-27 22:04:34', '192.168.16.1');
INSERT INTO `system_logs` VALUES (9, 'admin', '管理员登录', '2026-04-28 11:05:09', '192.168.16.1');
INSERT INTO `system_logs` VALUES (10, 'admin', '编辑公司信息 - 浦发银行', '2026-04-28 11:36:14', '192.168.16.1');
INSERT INTO `system_logs` VALUES (11, 'admin', '编辑公司信息 - 浦发银行', '2026-04-28 11:36:28', '192.168.16.1');
INSERT INTO `system_logs` VALUES (12, 'admin', '编辑公司信息 - ', '2026-04-28 11:36:51', '192.168.16.1');
INSERT INTO `system_logs` VALUES (13, 'wsy', '用户登录', '2026-04-28 11:42:01', '192.168.16.1');
INSERT INTO `system_logs` VALUES (14, 'admin', '管理员登录', '2026-04-29 22:18:44', '192.168.16.1');
INSERT INTO `system_logs` VALUES (15, 'admin2', '管理员注册', '2026-04-29 22:26:33', '192.168.16.1');
INSERT INTO `system_logs` VALUES (16, 'admin2', '管理员登录', '2026-04-29 22:26:56', '192.168.16.1');
INSERT INTO `system_logs` VALUES (17, 'admin', '管理员登录', '2026-04-29 22:38:39', '192.168.16.1');
INSERT INTO `system_logs` VALUES (18, 'admin', '管理员退出登录', '2026-04-29 22:39:00', '192.168.16.1');
INSERT INTO `system_logs` VALUES (19, 'admin', '管理员登录', '2026-04-29 22:39:01', '192.168.16.1');
INSERT INTO `system_logs` VALUES (20, 'admin', '管理员退出登录', '2026-04-29 22:39:53', '192.168.16.1');
INSERT INTO `system_logs` VALUES (21, 'wsy', '用户登录', '2026-04-30 12:32:34', '192.168.16.1');
INSERT INTO `system_logs` VALUES (22, 'admin', '管理员登录', '2026-04-30 14:59:48', '0.0.0.0');
INSERT INTO `system_logs` VALUES (23, 'admin', '管理员登录', '2026-04-30 14:59:55', '0.0.0.0');
INSERT INTO `system_logs` VALUES (24, 'admin', '管理员登录', '2026-04-30 14:59:55', '192.168.16.1');
INSERT INTO `system_logs` VALUES (25, 'wsy', '用户登录', '2026-04-30 15:00:14', '0.0.0.0');
INSERT INTO `system_logs` VALUES (26, 'wsy', '用户登录', '2026-04-30 15:20:58', '0.0.0.0');
INSERT INTO `system_logs` VALUES (27, 'wsy', '用户登录', '2026-04-30 15:21:54', '0.0.0.0');
INSERT INTO `system_logs` VALUES (28, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 15:22:34', '0.0.0.0');
INSERT INTO `system_logs` VALUES (29, 'wsy', '用户登录', '2026-04-30 15:25:19', '0.0.0.0');
INSERT INTO `system_logs` VALUES (30, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 15:25:50', '0.0.0.0');
INSERT INTO `system_logs` VALUES (31, 'wsy', '用户下单 - 卖出 000001 100股 @ 10', '2026-04-30 15:26:06', '0.0.0.0');
INSERT INTO `system_logs` VALUES (32, 'wsy', '用户登录', '2026-04-30 15:27:34', '0.0.0.0');
INSERT INTO `system_logs` VALUES (33, 'admin', '管理员登录', '2026-04-30 15:31:50', '0.0.0.0');
INSERT INTO `system_logs` VALUES (34, 'admin', '管理员登录', '2026-04-30 15:31:50', '192.168.16.1');
INSERT INTO `system_logs` VALUES (35, 'admin', '管理员退出登录', '2026-04-30 15:32:24', '192.168.16.1');
INSERT INTO `system_logs` VALUES (36, 'admin', '管理员登录', '2026-04-30 15:32:25', '0.0.0.0');
INSERT INTO `system_logs` VALUES (37, 'admin', '管理员登录', '2026-04-30 15:32:25', '192.168.16.1');
INSERT INTO `system_logs` VALUES (38, 'admin', '管理员退出登录', '2026-04-30 15:32:28', '192.168.16.1');
INSERT INTO `system_logs` VALUES (39, 'admin', '管理员登录', '2026-04-30 15:33:42', '0.0.0.0');
INSERT INTO `system_logs` VALUES (40, 'admin', '管理员登录', '2026-04-30 15:33:42', '192.168.16.1');
INSERT INTO `system_logs` VALUES (41, 'wsy', '用户登录', '2026-04-30 15:33:57', '0.0.0.0');
INSERT INTO `system_logs` VALUES (42, 'wsy', '用户登录', '2026-04-30 15:34:42', '0.0.0.0');
INSERT INTO `system_logs` VALUES (43, 'wsy', '用户登录', '2026-04-30 15:40:35', '0.0.0.0');
INSERT INTO `system_logs` VALUES (44, 'wsy', '用户登录', '2026-04-30 15:47:38', '0.0.0.0');
INSERT INTO `system_logs` VALUES (45, 'wsy', '用户登录', '2026-04-30 15:54:08', '0.0.0.0');
INSERT INTO `system_logs` VALUES (46, 'wsy', '用户登录', '2026-04-30 15:55:58', '0.0.0.0');
INSERT INTO `system_logs` VALUES (47, 'wsy', '用户登录', '2026-04-30 16:05:21', '0.0.0.0');
INSERT INTO `system_logs` VALUES (48, 'wsy', '用户登录', '2026-04-30 16:16:59', '0.0.0.0');
INSERT INTO `system_logs` VALUES (49, 'wsy', '用户登录', '2026-04-30 16:21:06', '0.0.0.0');
INSERT INTO `system_logs` VALUES (50, 'wsy', '用户登录', '2026-04-30 16:30:57', '0.0.0.0');
INSERT INTO `system_logs` VALUES (51, 'wsy', '用户登录', '2026-04-30 16:37:57', '0.0.0.0');
INSERT INTO `system_logs` VALUES (52, 'wsy', '用户登录', '2026-04-30 16:46:15', '0.0.0.0');
INSERT INTO `system_logs` VALUES (53, 'wsy', '用户登录', '2026-04-30 16:51:25', '0.0.0.0');
INSERT INTO `system_logs` VALUES (54, 'wsy', '用户登录', '2026-04-30 16:55:25', '0.0.0.0');
INSERT INTO `system_logs` VALUES (55, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 16:55:31', '0.0.0.0');
INSERT INTO `system_logs` VALUES (56, 'wsy', '用户登录', '2026-04-30 17:13:55', '0.0.0.0');
INSERT INTO `system_logs` VALUES (57, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:14:42', '0.0.0.0');
INSERT INTO `system_logs` VALUES (58, 'wsy', '用户登录', '2026-04-30 17:25:37', '0.0.0.0');
INSERT INTO `system_logs` VALUES (59, 'wsy', '用户登录', '2026-04-30 17:27:23', '0.0.0.0');
INSERT INTO `system_logs` VALUES (60, 'wsy', '用户登录', '2026-04-30 17:27:59', '0.0.0.0');
INSERT INTO `system_logs` VALUES (61, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:28:02', '0.0.0.0');
INSERT INTO `system_logs` VALUES (62, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:29:23', '0.0.0.0');
INSERT INTO `system_logs` VALUES (63, 'wsy', '订单成交 - 买入 000001 100股 @ 10', '2026-04-30 17:29:29', '0.0.0.0');
INSERT INTO `system_logs` VALUES (64, 'wsy', '用户登录', '2026-04-30 17:35:13', '0.0.0.0');
INSERT INTO `system_logs` VALUES (65, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:35:25', '0.0.0.0');
INSERT INTO `system_logs` VALUES (66, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:35:28', '0.0.0.0');
INSERT INTO `system_logs` VALUES (67, 'wsy', '订单成交 - 买入 000001 100股 @ 10', '2026-04-30 17:35:52', '0.0.0.0');
INSERT INTO `system_logs` VALUES (68, 'wsy', '订单成交 - 买入 000001 100股 @ 10', '2026-04-30 17:36:11', '0.0.0.0');
INSERT INTO `system_logs` VALUES (69, 'wsy', '用户下单 - 买入 000001 100股 @ 10', '2026-04-30 17:36:27', '0.0.0.0');
INSERT INTO `system_logs` VALUES (70, 'wsy', '订单成交 - 买入 000001 100股 @ 10', '2026-04-30 17:36:30', '0.0.0.0');
INSERT INTO `system_logs` VALUES (71, 'wsy', '用户登录', '2026-04-30 17:38:38', '0.0.0.0');
INSERT INTO `system_logs` VALUES (72, 'wsy', '用户登录', '2026-04-30 18:25:52', '0.0.0.0');
INSERT INTO `system_logs` VALUES (73, 'wsy', '用户登录', '2026-04-30 18:34:53', '0.0.0.0');
INSERT INTO `system_logs` VALUES (74, 'wsy', '用户登录', '2026-04-30 18:51:35', '0.0.0.0');
INSERT INTO `system_logs` VALUES (75, 'wsy', '用户登录', '2026-04-30 18:58:53', '0.0.0.0');
INSERT INTO `system_logs` VALUES (76, 'wsy', '用户登录', '2026-04-30 19:15:14', '0.0.0.0');
INSERT INTO `system_logs` VALUES (77, 'wsy', '用户登录', '2026-04-30 19:17:48', '0.0.0.0');
INSERT INTO `system_logs` VALUES (78, 'wsy', '用户登录', '2026-04-30 19:24:24', '0.0.0.0');
INSERT INTO `system_logs` VALUES (79, 'wsy', '用户登录', '2026-04-30 19:33:47', '0.0.0.0');
INSERT INTO `system_logs` VALUES (80, 'admin', '管理员登录', '2026-04-30 20:48:07', '0.0.0.0');
INSERT INTO `system_logs` VALUES (81, 'admin', '管理员登录', '2026-04-30 20:48:07', '192.168.16.1');
INSERT INTO `system_logs` VALUES (82, 'admin', '修改公告状态 - 业绩预告 改为 发布', '2026-04-30 20:48:34', '192.168.16.1');
INSERT INTO `system_logs` VALUES (83, 'admin', '修改公告状态 - 业绩预告 改为 撤回', '2026-04-30 20:48:57', '192.168.16.1');
INSERT INTO `system_logs` VALUES (84, 'admin', '修改公告状态 - 业绩预告 改为 发布', '2026-04-30 20:49:02', '192.168.16.1');
INSERT INTO `system_logs` VALUES (85, 'admin', '管理员登录', '2026-04-30 20:54:30', '0.0.0.0');
INSERT INTO `system_logs` VALUES (86, 'admin', '管理员登录', '2026-04-30 20:54:30', '192.168.16.1');
INSERT INTO `system_logs` VALUES (87, 'admin', '发布公告 - 111111', '2026-04-30 20:55:03', '192.168.16.1');
INSERT INTO `system_logs` VALUES (88, 'admin', '修改公告状态 - 111111 改为 发布', '2026-04-30 20:55:10', '192.168.16.1');

-- ----------------------------
-- Table structure for trades
-- ----------------------------
DROP TABLE IF EXISTS `trades`;
CREATE TABLE `trades`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `order_id` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `side` varchar(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `quantity` int NOT NULL,
  `price` double NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_order`(`order_id` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 20 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of trades
-- ----------------------------
INSERT INTO `trades` VALUES (17, '267B8778', 'wsy', '000001', '买入', 100, 10, '2026-04-30 17:35:52');
INSERT INTO `trades` VALUES (18, '8191CE4E', 'wsy', '000001', '买入', 100, 10, '2026-04-30 17:36:11');
INSERT INTO `trades` VALUES (19, 'E3139414', 'wsy', '000001', '买入', 100, 10, '2026-04-30 17:36:30');

-- ----------------------------
-- Table structure for transactions
-- ----------------------------
DROP TABLE IF EXISTS `transactions`;
CREATE TABLE `transactions`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `type` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT 'deposit/withdraw/buy/sell/freeze/unfreeze',
  `amount` decimal(18, 2) NOT NULL COMMENT '正数=入账，负数=出账',
  `balance_before` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '交易前余额',
  `balance_after` decimal(18, 2) NULL DEFAULT 0.00 COMMENT '交易后余额',
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT 'completed' COMMENT 'completed/pending/failed',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '' COMMENT '备注',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  INDEX `idx_user_created`(`user_id` ASC, `created_at` DESC) USING BTREE,
  CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE = InnoDB AUTO_INCREMENT = 4 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci COMMENT = '资金流水' ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of transactions
-- ----------------------------
INSERT INTO `transactions` VALUES (1, 5, 'deposit', 1000.00, 100000.00, 101000.00, 'completed', '充值', '2026-04-30 15:27:40');
INSERT INTO `transactions` VALUES (2, 5, 'withdraw', -500.00, 101000.00, 100500.00, 'completed', '提现', '2026-04-30 15:28:08');
INSERT INTO `transactions` VALUES (3, 5, 'withdraw', -500.00, 100500.00, 100000.00, 'completed', '提现', '2026-04-30 15:28:13');

-- ----------------------------
-- Table structure for user_watched_symbols
-- ----------------------------
DROP TABLE IF EXISTS `user_watched_symbols`;
CREATE TABLE `user_watched_symbols`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `symbol` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `uniq_user_symbol`(`username` ASC, `symbol` ASC) USING BTREE,
  INDEX `idx_username`(`username` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 5 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of user_watched_symbols
-- ----------------------------
INSERT INTO `user_watched_symbols` VALUES (2, 'wsy', '000001', '2026-04-25 17:34:48');
INSERT INTO `user_watched_symbols` VALUES (3, 'wsy', '000333', '2026-04-25 21:17:55');
INSERT INTO `user_watched_symbols` VALUES (4, 'wsy', '000002', '2026-04-27 20:17:49');

-- ----------------------------
-- Table structure for users
-- ----------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users`  (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `password_hash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `salt` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `real_name` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `email` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `phone` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `id_card` varchar(32) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `address` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL,
  `last_login_time` timestamp NULL DEFAULT NULL,
  `status` varchar(16) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT '正常',
  PRIMARY KEY (`id`) USING BTREE,
  UNIQUE INDEX `username`(`username` ASC) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 6 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of users
-- ----------------------------
INSERT INTO `users` VALUES (2, 'www', 'b6fc394fba8f118959d6bfaf8feccf7e3bdcbe75f398ebb3a8fdeff8be22a030', '2f38f5af-a850-47bd-9735-c7738179e76b', '2025-10-28 17:51:16', '王富贵', 'sdfsadfasdf@qq.com', '18873936243', '456456465545646', '湖南', '2025-11-17 14:51:49', '正常');
INSERT INTO `users` VALUES (4, 'qqq', 'a5de5c1be6f252b11022a7f6532128a9567abcde1153725494540f18da3585bd', 'a56b9564-6613-4d95-93fa-3fc7681c57c9', '2025-11-05 01:34:52', 'qqq', 'qqq@example.com', '', '', '', '2025-11-05 01:35:12', '正常');
INSERT INTO `users` VALUES (5, 'wsy', 'd4ad4b5645c721b303615eae4f1926fbf2e503f99fc8aa21d9b4900c4eb2dd26', 'ae58d77b-593a-4a2c-9c56-df153a0c4564', '2026-04-19 10:52:37', 'jjjjj', '123456789@qq.com', '13456789123', '123456789123456', 'ssfsf', '2026-04-30 19:33:47', '正常');

SET FOREIGN_KEY_CHECKS = 1;
