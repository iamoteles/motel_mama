-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         12.0.2-MariaDB - mariadb.org binary distribution
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.11.0.7065
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para mmama
CREATE DATABASE IF NOT EXISTS `mmama` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_uca1400_ai_ci */;
USE `mmama`;

-- Volcando estructura para tabla mmama.alimentar_productos
CREATE TABLE IF NOT EXISTS `alimentar_productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_producto` int(11) NOT NULL,
  `cantidad_stock` int(11) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  `arqueo` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `id_producto` (`id_producto`),
  KEY `ix_alimentar_productos_id` (`id`),
  CONSTRAINT `alimentar_productos_ibfk_1` FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.alimentar_productos: ~12 rows (aproximadamente)
INSERT INTO `alimentar_productos` (`id`, `id_producto`, `cantidad_stock`, `fecha_creacion`, `arqueo`) VALUES
	(1, 1, 42, '2025-12-19 23:49:02', 4),
	(2, 2, 8, '2025-12-20 00:13:24', 4),
	(3, 20, 10, '2025-12-20 00:16:58', 4),
	(4, 4, 1, '2025-12-20 00:17:24', 4),
	(5, 11, 1, '2025-12-20 00:17:42', 4),
	(6, 10, 1, '2025-12-20 00:17:42', 4),
	(7, 9, 1, '2025-12-20 00:17:42', 4),
	(8, 8, 1, '2025-12-20 00:17:42', 4),
	(9, 7, 1, '2025-12-20 00:17:42', 4),
	(10, 3, 5, '2025-12-20 00:20:12', 4),
	(11, 3, 1, '2025-12-20 00:20:45', 4),
	(12, 3, 1, '2025-12-20 00:28:35', 4),
	(13, 3, 1, '2025-12-20 00:31:34', 4),
	(14, 3, 1, '2025-12-20 00:34:34', 4),
	(15, 1, 9, '2025-12-27 16:18:43', 5);

-- Volcando estructura para tabla mmama.arqueo
CREATE TABLE IF NOT EXISTS `arqueo` (
  `numero` int(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.arqueo: ~0 rows (aproximadamente)
INSERT INTO `arqueo` (`numero`) VALUES
	(5);

-- Volcando estructura para tabla mmama.arqueo_cierre
CREATE TABLE IF NOT EXISTS `arqueo_cierre` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `ventas` int(10) NOT NULL DEFAULT 0,
  `ventas_efectivo` int(10) NOT NULL DEFAULT 0,
  `ventas_nequi` int(10) NOT NULL DEFAULT 0,
  `ventas_datafono` int(10) NOT NULL DEFAULT 0,
  `venta_total` int(10) NOT NULL DEFAULT 0,
  `ingreso_caja` int(10) NOT NULL DEFAULT 0,
  `patio` int(10) NOT NULL DEFAULT 0,
  `egreso_proveedor` int(10) NOT NULL DEFAULT 0,
  `egreso_empleado` int(10) NOT NULL DEFAULT 0,
  `egreso_otros` int(10) NOT NULL DEFAULT 0,
  `egreso_total` int(10) NOT NULL DEFAULT 0,
  `creditos` int(10) NOT NULL DEFAULT 0,
  `sub_total` int(10) NOT NULL DEFAULT 0,
  `cuadre_manual` int(10) NOT NULL DEFAULT 0,
  `descuadre` tinyint(4) NOT NULL DEFAULT 0,
  `arqueo` int(2) NOT NULL DEFAULT 0,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.arqueo_cierre: ~4 rows (aproximadamente)
INSERT INTO `arqueo_cierre` (`id`, `ventas`, `ventas_efectivo`, `ventas_nequi`, `ventas_datafono`, `venta_total`, `ingreso_caja`, `patio`, `egreso_proveedor`, `egreso_empleado`, `egreso_otros`, `egreso_total`, `creditos`, `sub_total`, `cuadre_manual`, `descuadre`, `arqueo`, `fecha_creacion`) VALUES
	(5, 283000, 283000, 0, 0, 296000, 0, 13000, 76000, 0, 0, 76000, 65000, 220000, 200000, 1, 1, '2025-12-02 13:41:41'),
	(6, 88000, 68000, 15000, 5000, 95000, 0, 7000, 10000, 0, 0, 10000, 85000, 85000, 85000, 0, 2, '2025-12-02 23:48:40'),
	(7, 30000, 0, 0, 0, 38000, 0, 8000, 0, 0, 0, 0, 0, 38000, 37000, 1, 3, '2025-12-04 15:11:20'),
	(8, 892000, 853000, 25000, 14000, 1262000, 340000, 30000, 132000, 0, 0, 132000, 583503, 1130000, 112500000, 1, 4, '2025-12-27 16:10:43');

-- Volcando estructura para tabla mmama.caja_menor
CREATE TABLE IF NOT EXISTS `caja_menor` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `monto` float NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `arqueo` int(11) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_caja_menor_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.caja_menor: ~2 rows (aproximadamente)
INSERT INTO `caja_menor` (`id`, `monto`, `descripcion`, `arqueo`, `fecha_creacion`) VALUES
	(1, 350000, 'Alimentar caja', 2, '2025-12-03 23:45:57'),
	(3, 340000, 'Pa comprar toallas', 4, '2025-12-04 22:51:46');

-- Volcando estructura para tabla mmama.configuracion
CREATE TABLE IF NOT EXISTS `configuracion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `clave` varchar(50) NOT NULL,
  `valor` varchar(255) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `actualizado_en` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.configuracion: ~2 rows (aproximadamente)
INSERT INTO `configuracion` (`id`, `clave`, `valor`, `descripcion`, `actualizado_en`) VALUES
	(1, 'cleanupTimeMinutes', '2', 'Tiempo en minutos para limpiar habitación', '2025-11-22 14:55:21'),
	(2, 'amanecidaPrice', '68000', 'Precio por defecto para amanecida', '2025-11-22 17:45:32');

-- Volcando estructura para tabla mmama.empleado
CREATE TABLE IF NOT EXISTS `empleado` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL DEFAULT '',
  `direccion` varchar(20) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `fecha_creacion` datetime NOT NULL,
  `fecha_actualizacion` datetime DEFAULT NULL,
  `activo` int(2) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=MyISAM AUTO_INCREMENT=12 DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- Volcando datos para la tabla mmama.empleado: 2 rows
/*!40000 ALTER TABLE `empleado` DISABLE KEYS */;
INSERT INTO `empleado` (`id`, `nombre`, `direccion`, `telefono`, `fecha_creacion`, `fecha_actualizacion`, `activo`) VALUES
	(9, 'Franquie', 'La pradera', 'null', '2025-11-10 00:35:06', '2025-11-10 01:49:31', 1),
	(11, 'Misael', '', '301', '2025-11-10 01:45:07', '2025-11-20 22:12:24', 1);
/*!40000 ALTER TABLE `empleado` ENABLE KEYS */;

-- Volcando estructura para tabla mmama.empresa
CREATE TABLE IF NOT EXISTS `empresa` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `nit` varchar(20) NOT NULL,
  `direccion` varchar(200) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `id_regimen` int(11) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nit` (`nit`),
  KEY `id_regimen` (`id_regimen`),
  KEY `ix_empresa_id` (`id`),
  CONSTRAINT `empresa_ibfk_1` FOREIGN KEY (`id_regimen`) REFERENCES `regimen` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.empresa: ~1 rows (aproximadamente)
INSERT INTO `empresa` (`id`, `nombre`, `nit`, `direccion`, `telefono`, `id_regimen`, `fecha_creacion`) VALUES
	(1, 'Motel mama', '123', 'Via Juan Mina ', '300', 1, '2025-12-03 23:03:06');

-- Volcando estructura para tabla mmama.estado_habitacion
CREATE TABLE IF NOT EXISTS `estado_habitacion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_habitacion` int(11) NOT NULL,
  `status` enum('available','occupied','cleaning') DEFAULT 'available',
  `entry_time` time DEFAULT NULL,
  `exit_time` time DEFAULT NULL,
  `amanecida_activa` tinyint(1) DEFAULT 0,
  `amanecida_precio` decimal(10,2) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `id_habitacion` (`id_habitacion`),
  CONSTRAINT `estado_habitacion_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.estado_habitacion: ~7 rows (aproximadamente)
INSERT INTO `estado_habitacion` (`id`, `id_habitacion`, `status`, `entry_time`, `exit_time`, `amanecida_activa`, `amanecida_precio`, `updated_at`) VALUES
	(1, 1, 'available', NULL, NULL, 0, NULL, '2025-12-28 02:09:21'),
	(2, 2, 'occupied', '00:28:58', NULL, 0, NULL, '2025-12-20 10:28:58'),
	(3, 4, 'available', NULL, NULL, 0, NULL, '2025-12-28 02:03:23'),
	(4, 3, 'occupied', '23:28:21', NULL, 0, NULL, '2025-12-23 09:28:21'),
	(5, 5, 'available', NULL, NULL, 0, NULL, '2025-12-16 22:28:43'),
	(6, 14, 'available', NULL, NULL, 0, NULL, '2025-12-28 22:20:00'),
	(7, 20, 'occupied', '20:41:36', NULL, NULL, NULL, '2026-01-03 06:41:36');

-- Volcando estructura para tabla mmama.festivos
CREATE TABLE IF NOT EXISTS `festivos` (
  `dia` date NOT NULL,
  PRIMARY KEY (`dia`)
) ENGINE=MyISAM DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- Volcando datos para la tabla mmama.festivos: 8 rows
/*!40000 ALTER TABLE `festivos` DISABLE KEYS */;
INSERT INTO `festivos` (`dia`) VALUES
	('2019-07-20'),
	('2019-08-07'),
	('2019-08-19'),
	('2019-10-14'),
	('2019-11-04'),
	('2019-11-11'),
	('2019-12-25'),
	('2020-01-01');
/*!40000 ALTER TABLE `festivos` ENABLE KEYS */;

-- Volcando estructura para tabla mmama.gastos_empleados
CREATE TABLE IF NOT EXISTS `gastos_empleados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_empleado` int(11) NOT NULL,
  `monto` float NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `arqueo` int(11) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.gastos_empleados: ~2 rows (aproximadamente)
INSERT INTO `gastos_empleados` (`id`, `id_empleado`, `monto`, `descripcion`, `arqueo`, `fecha_creacion`) VALUES
	(1, 11, 10000, 'Pago quince noviebre', 1, '2025-11-27 20:41:30'),
	(2, 9, 18000, 'Día', 1, '2025-11-27 21:14:23'),
	(3, 9, 10000, 'Diciembre', 2, '2025-12-02 19:01:50');

-- Volcando estructura para tabla mmama.gastos_otros
CREATE TABLE IF NOT EXISTS `gastos_otros` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_tipo_gasto` int(11) NOT NULL,
  `monto` float NOT NULL,
  `credito` float DEFAULT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `arqueo` int(11) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `id_tipo_gasto` (`id_tipo_gasto`),
  KEY `ix_gastos_otros_id` (`id`),
  CONSTRAINT `gastos_otros_ibfk_1` FOREIGN KEY (`id_tipo_gasto`) REFERENCES `tipo_gasto` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.gastos_otros: ~2 rows (aproximadamente)
INSERT INTO `gastos_otros` (`id`, `id_tipo_gasto`, `monto`, `credito`, `descripcion`, `arqueo`, `fecha_creacion`) VALUES
	(2, 2, 26000, 0, 'Pago día', 1, '2025-11-27 21:04:46'),
	(3, 1, 10000, 65000, 'compra mes', 1, '2025-11-28 16:44:42'),
	(4, 1, 0, 50000, '', 2, '2025-12-02 19:54:39'),
	(5, 1, 10000, 90000, 'hoyu', 4, '2025-12-14 21:21:54'),
	(6, 2, 30000, 0, 'pago de sueldo', 4, '2025-12-27 16:09:11');

-- Volcando estructura para tabla mmama.gastos_proveedores
CREATE TABLE IF NOT EXISTS `gastos_proveedores` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_proveedor` int(11) NOT NULL,
  `factura` varchar(50) NOT NULL,
  `monto` float NOT NULL,
  `credito` float DEFAULT NULL,
  `arqueo` int(11) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.gastos_proveedores: ~2 rows (aproximadamente)
INSERT INTO `gastos_proveedores` (`id`, `id_proveedor`, `factura`, `monto`, `credito`, `arqueo`, `fecha_creacion`) VALUES
	(38, 2, '0114', 0, 50000, 5, '2025-12-30 14:30:50'),
	(39, 2, '3399885544', 0, 36000, 5, '2025-12-30 22:03:40');

-- Volcando estructura para tabla mmama.gastos_proveedores_detallado
CREATE TABLE IF NOT EXISTS `gastos_proveedores_detallado` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `id_proveedor` int(11) NOT NULL,
  `product_code` varchar(50) DEFAULT NULL,
  `product_description` varchar(255) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.gastos_proveedores_detallado: ~2 rows (aproximadamente)
INSERT INTO `gastos_proveedores_detallado` (`id`, `id_proveedor`, `product_code`, `product_description`, `quantity`) VALUES
	(5, 38, '1', 'COCA COLA 350', 10),
	(6, 39, '1', 'COCA COLA 350', 1);

-- Volcando estructura para tabla mmama.habitacion
CREATE TABLE IF NOT EXISTS `habitacion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL DEFAULT '',
  `id_tipo_habitacion` int(2) NOT NULL DEFAULT 0,
  `fecha_creacion` datetime DEFAULT '0000-00-00 00:00:00',
  `fecha_actualizacion` datetime DEFAULT '0000-00-00 00:00:00',
  `activo` int(11) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.habitacion: ~20 rows (aproximadamente)
INSERT INTO `habitacion` (`id`, `nombre`, `id_tipo_habitacion`, `fecha_creacion`, `fecha_actualizacion`, `activo`) VALUES
	(1, '1', 2, '2025-11-10 22:39:48', '2025-11-17 17:13:14', 1),
	(2, '2', 2, '2025-11-16 03:40:08', '2025-11-17 18:12:17', 1),
	(3, '3', 2, '2025-11-17 17:06:55', '2025-11-23 06:50:37', 1),
	(4, '4', 1, '2025-11-19 21:07:26', '2025-11-19 21:07:26', 1),
	(5, '5', 1, '2025-11-20 18:35:06', '2025-11-20 18:35:06', 1),
	(6, '6', 2, '2025-12-28 12:12:58', '2025-12-28 12:12:58', 1),
	(7, '7', 2, '2025-12-28 12:13:07', '2025-12-28 12:13:07', 1),
	(8, '8', 2, '2025-12-28 12:13:12', '2025-12-28 12:13:12', 1),
	(9, '9', 2, '2025-12-28 12:13:19', '2025-12-28 12:13:19', 1),
	(10, '10', 2, '2025-12-28 12:13:24', '2025-12-28 12:13:24', 1),
	(11, '11', 4, '2025-12-28 12:13:36', '2025-12-28 12:15:58', 1),
	(12, '12', 1, '2025-12-28 12:16:23', '2025-12-28 12:16:23', 1),
	(13, '13', 1, '2025-12-28 12:16:35', '2025-12-28 12:16:35', 1),
	(14, '14', 1, '2025-12-28 12:16:49', '2025-12-28 12:16:49', 1),
	(15, '15', 1, '2025-12-28 12:16:55', '2025-12-28 12:16:55', 1),
	(16, '16', 1, '2025-12-28 12:17:00', '2025-12-28 12:17:00', 1),
	(17, '17', 1, '2025-12-28 12:17:04', '2025-12-28 12:17:04', 1),
	(18, '18', 1, '2025-12-28 12:17:10', '2025-12-28 12:17:10', 1),
	(19, '19', 1, '2025-12-28 12:17:15', '2025-12-28 12:17:15', 1),
	(20, '20', 1, '2025-12-28 12:17:21', '2025-12-28 12:17:21', 1);

-- Volcando estructura para tabla mmama.habitacion_producto_temp
CREATE TABLE IF NOT EXISTS `habitacion_producto_temp` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_habitacion` int(11) NOT NULL,
  `product_code` varchar(50) NOT NULL,
  `product_description` varchar(255) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_habitacion_producto` (`id_habitacion`,`product_code`),
  CONSTRAINT `habitacion_producto_temp_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=43 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.habitacion_producto_temp: ~0 rows (aproximadamente)

-- Volcando estructura para tabla mmama.patio
CREATE TABLE IF NOT EXISTS `patio` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_producto` varchar(14) NOT NULL,
  `cantidad` int(4) NOT NULL DEFAULT 0,
  `valor` int(7) NOT NULL DEFAULT 0,
  `total` int(7) NOT NULL DEFAULT 0,
  `fecha_creacion` datetime NOT NULL,
  `arqueo` int(11) NOT NULL,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=MyISAM AUTO_INCREMENT=23074 DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- Volcando datos para la tabla mmama.patio: 21 rows
/*!40000 ALTER TABLE `patio` DISABLE KEYS */;
INSERT INTO `patio` (`id`, `id_producto`, `cantidad`, `valor`, `total`, `fecha_creacion`, `arqueo`) VALUES
	(23053, '4', 1, 3000, 3000, '2025-11-25 01:39:37', 1),
	(23054, '4', 1, 3000, 3000, '2025-11-24 20:56:01', 1),
	(23055, '4', 1, 3000, 3000, '2025-11-26 10:24:31', 1),
	(23056, '3', 1, 4000, 4000, '2025-11-26 10:24:43', 1),
	(23057, '2', 1, 4000, 4000, '2025-12-02 17:13:46', 2),
	(23058, '4', 1, 3000, 3000, '2025-12-02 17:30:27', 2),
	(23059, '2', 1, 4000, 4000, '2025-12-04 15:10:15', 3),
	(23060, '3', 1, 4000, 4000, '2025-12-04 15:10:15', 3),
	(23061, '3', 1, 4000, 4000, '2025-12-09 20:23:30', 4),
	(23062, '4', 1, 3000, 3000, '2025-12-10 23:59:49', 4),
	(23063, '2', 1, 4000, 4000, '2025-12-11 21:31:21', 4),
	(23064, '1', 1, 4000, 4000, '2025-12-18 01:03:27', 4),
	(23065, '9', 1, 4000, 4000, '2025-12-27 02:33:13', 4),
	(23066, '6', 1, 5000, 5000, '2025-12-27 02:33:13', 4),
	(23067, '3', 1, 3000, 3000, '2025-12-27 02:33:13', 4),
	(23068, '7', 1, 1000, 1000, '2025-12-27 02:33:13', 4),
	(23069, '10', 1, 2000, 2000, '2025-12-27 02:33:13', 4),
	(23070, '1', 1, 4000, 4000, '2025-12-27 16:12:31', 5),
	(23071, '1', 1, 4000, 4000, '2025-12-28 02:32:04', 5),
	(23072, '17', 1, 3000, 3000, '2026-01-02 08:40:11', 5),
	(23073, '15', 1, 6000, 6000, '2026-01-02 14:13:37', 5);
/*!40000 ALTER TABLE `patio` ENABLE KEYS */;

-- Volcando estructura para tabla mmama.perfiles
CREATE TABLE IF NOT EXISTS `perfiles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nombre` (`nombre`),
  KEY `ix_perfiles_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.perfiles: ~4 rows (aproximadamente)
INSERT INTO `perfiles` (`id`, `nombre`, `descripcion`) VALUES
	(1, 'Admin', 'Todos los permisos'),
	(2, 'Operador', 'Acceso limitado'),
	(3, 'Operador2', 'Acceso limitado'),
	(4, 'Operador3', 'Acceso limitado'),
	(5, 'Cajero', 'Acceso solo caja');

-- Volcando estructura para tabla mmama.permisos
CREATE TABLE IF NOT EXISTS `permisos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `perfil_id` int(11) NOT NULL,
  `modulo` varchar(100) NOT NULL,
  `acciones` varchar(500) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_perfil_modulo` (`perfil_id`,`modulo`),
  KEY `ix_permisos_id` (`id`),
  CONSTRAINT `permisos_ibfk_1` FOREIGN KEY (`perfil_id`) REFERENCES `perfiles` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=151 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.permisos: ~30 rows (aproximadamente)
INSERT INTO `permisos` (`id`, `perfil_id`, `modulo`, `acciones`) VALUES
	(17, 5, 'habitaciones', '["listar", "editar"]'),
	(18, 5, 'movimiento', '["listar", "editar"]'),
	(19, 5, 'caja', '["listar", "editar"]'),
	(20, 5, 'cerrar_arqueo', '["editar", "listar"]'),
	(79, 4, 'patio', '["editar", "listar"]'),
	(80, 4, 'habitaciones', '["listar", "editar"]'),
	(126, 1, 'habitaciones', '["editar", "listar"]'),
	(127, 1, 'movimiento', '["listar", "editar"]'),
	(128, 1, 'caja', '["editar", "listar"]'),
	(129, 1, 'reportes', '["listar", "editar"]'),
	(130, 1, 'informacion-general', '["editar", "listar"]'),
	(131, 1, 'configuracion', '["listar", "editar"]'),
	(132, 1, 'empleados', '["listar", "adicionar", "editar", "borrar"]'),
	(133, 1, 'productos', '["borrar", "editar", "adicionar", "listar"]'),
	(134, 1, 'proveedores', '["listar", "adicionar", "editar", "borrar"]'),
	(135, 1, 'tipo-habitacion', '["listar", "adicionar", "editar", "borrar"]'),
	(136, 1, 'habitacion', '["borrar", "editar", "adicionar", "listar"]'),
	(137, 1, 'tipo-gasto', '["listar", "adicionar", "editar", "borrar"]'),
	(138, 1, 'regimen', '["borrar", "editar", "adicionar", "listar"]'),
	(139, 1, 'gastos', '["listar", "adicionar", "editar", "borrar"]'),
	(140, 1, 'caja_menor', '["borrar", "adicionar", "listar", "editar"]'),
	(141, 1, 'cerrar_arqueo', '["editar", "listar"]'),
	(142, 1, 'usuarios', '["listar", "editar"]'),
	(143, 1, 'perfiles', '["listar", "editar"]'),
	(144, 1, 'limpiar-hab', '["listar", "editar"]'),
	(145, 1, 'empresa', '["listar", "editar"]'),
	(146, 1, 'patio', '["listar", "editar"]'),
	(147, 1, 'sacar_stock', '["listar", "editar"]'),
	(148, 1, 'reporte_gastos', '["listar", "editar"]'),
	(149, 1, 'reportes_programado', '["editar", "listar"]'),
	(150, 2, 'habitaciones', '["listar", "editar"]');

-- Volcando estructura para tabla mmama.productos
CREATE TABLE IF NOT EXISTS `productos` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `precio` varchar(8) NOT NULL,
  `iva` int(11) DEFAULT NULL,
  `cantidad` int(11) DEFAULT NULL,
  `stock` int(11) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  `fecha_actualizacion` datetime DEFAULT NULL,
  `activo` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_productos_nombre` (`nombre`),
  KEY `ix_productos_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=150 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.productos: ~149 rows (aproximadamente)
INSERT INTO `productos` (`id`, `nombre`, `precio`, `iva`, `cantidad`, `stock`, `fecha_creacion`, `fecha_actualizacion`, `activo`) VALUES
	(1, 'COCA COLA 350', '4000', 0, 99, 53, '2025-11-10 04:45:25', '2025-12-31 03:03:40', 1),
	(2, 'DUO', '4000', 0, 8, 0, '2025-11-10 04:45:25', '2025-12-20 05:13:24', 1),
	(3, 'POSTOBON PERSONAL', '3000', 0, 14, 63, '2025-11-10 04:45:25', '2025-12-27 07:33:14', 1),
	(4, 'BOM BOM BUM', '1000', 0, 228, 0, '2025-11-10 04:45:25', '2025-12-20 05:17:24', 1),
	(5, 'PONY MALTA', '3000', 0, 0, 10, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(6, 'SALCHICHA LATA', '5000', 0, 48, 1, '2025-11-10 04:45:25', '2025-12-27 07:33:14', 1),
	(7, 'GALLETAS', '1000', 0, 46, 0, '2025-11-10 04:45:25', '2025-12-27 07:33:14', 1),
	(8, 'DE TODITO ', '4000', 0, 18, 0, '2025-11-10 04:45:25', '2025-12-20 05:17:42', 1),
	(9, 'PRESERVATIVOS 3X1', '4000', 0, 431, 0, '2025-11-10 04:45:25', '2025-12-27 07:33:13', 1),
	(10, 'SANITARIAS TOALLAS', '2000', 0, 41, 0, '2025-11-10 04:45:25', '2025-12-27 07:33:14', 1),
	(11, 'PROTECTORES', '500', 0, 218, 19, '2025-11-10 04:45:25', '2025-12-20 05:17:42', 1),
	(12, 'CERVEZA BUSCH LIGHT', '5000', 0, 0, 2, '2025-11-10 04:45:25', '2025-12-28 18:41:37', 1),
	(13, 'FOSFORO', '300', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(14, 'DOLEX', '800', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(15, 'GATORADE', '6000', 0, 14, 15, '2025-11-10 04:45:25', '2026-01-02 19:13:37', 1),
	(16, 'AGUA Y CON GAS', '3000', 0, 172, 66, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(17, 'LIGTH AGUILA ', '3000', 0, 47, 56, '2025-11-10 04:45:25', '2026-01-02 13:40:11', 1),
	(18, 'BOM FIES LUA', '3000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(19, 'PRESTOBARBA', '5000', 0, 41, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(20, 'LECHE CONDENSADA', '4000', 0, 102, 50, '2025-11-10 04:45:25', '2025-12-20 05:16:58', 1),
	(21, 'SHAMPOO COGIN', '1500', 0, 49, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(22, 'ACONDICIONADOR', '1500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(23, 'TOALLAS DESECHABLES', '4000', 0, 47, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(24, 'SABANA ADICIONAL', '1000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(25, 'HIELO', '1000', 0, 45, 1, '2025-11-10 04:45:25', '2025-12-16 18:17:33', 1),
	(26, 'DESODORANTE', '1000', 0, 48, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(27, 'CEPILLO DENTAL', '3000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(28, 'TE HELADO + TE CON GAS', '2500', 0, 0, 16, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(29, 'CHICLE PEQUEÑO', '500', 0, 31, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(30, 'CHICLE GRANDE', '1600', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(31, 'MECHERAS', '3000', 0, 10, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(32, 'PEINILLA', '1000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(33, 'ATUN', '8000', 0, 0, 50, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(34, 'COCO', '2000', 0, 50, 20, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(35, 'RHYNO', '16000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(36, 'LUBRICANTE', '11000', 0, 48, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(37, 'MEDELLIN ', '30000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(38, 'ANTIOQUEÑO', '28000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(39, 'CLUB COLOMBIA', '3500', 0, 0, 28, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(40, 'REDS LATA', '3000', 0, 50, 32, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(41, 'SPARTA', '3000', 0, 50, 10, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(42, 'HIT VITAL + JUGO HIT', '4000', 0, 174, 61, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(43, 'ASPIRINA EFEVECENTE', '1500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(44, 'COLGATE', '6000', 0, 15, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(45, 'PAPITA', '3000', 0, 72, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(46, 'BRETAÑA', '4000', 0, 24, 14, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(47, 'AREQUIPE', '1000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(48, 'GALETAS SALTIN', '2500', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(49, 'SAL FRUTAS LUA', '3000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(50, 'HALLS', '5000', 0, 143, 48, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(51, 'BELMONT', '3000', 0, 0, 7, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(52, 'CREMA PEINAR', '1000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(53, 'CIALIS', '15000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(54, 'LUBE ANAL', '8000', 0, 49, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(55, 'CINCO POLVO', '6000', 0, 50, 5, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(56, 'SR TORONJO', '2000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(57, 'PERSONA ADICIONAL', '10000', 0, 978, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(58, 'AGUILA CERO', '2500', 0, 0, 12, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(59, 'SPEED MAX', '5000', 0, 22, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(60, 'LUBRICANTE THE MOON', '6000', 0, 46, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(61, 'BEBIDA DE LOS DIOSES', '3000', 0, 50, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(62, 'KOLA ROMAN 2LTRS', '3000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(63, 'SILDENAFIL - TARRO', '5000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(64, 'ACEITE', '4000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(65, 'ORGAMIX', '11000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(66, 'VIRGIN LIQUIDO', '11000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(67, 'POWER', '6000', 0, 8, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(68, 'STAY HARD RETARDANTE', '11000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(69, 'DILATADOR ANAL', '12000', 0, 38, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(70, 'BODY HEAT ACEITE CALIEN', '5500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(71, 'LUBRICANTE FISIOMAX', '3000', 0, 49, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(72, 'BODY COOL', '11000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(73, 'MULTIORGASMIX', '11000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(74, 'VELAS 3 X 1', '6000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(75, 'TRIDEN GRANDE', '2000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(76, 'LUCKY STRIKE', '15000', 0, 25, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(77, 'MARLBORO', '4000', 0, 0, 8, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(78, 'AGUILA NEGRA', '3500', 0, 0, 28, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(79, 'CONTROL TV PREST', '500', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(80, 'ACEITE JHONSON', '3000', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(81, 'RED BULL', '12000', 0, 48, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(82, 'CERVEZA CORONA', '3500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(83, 'FRITO LAY', '2500', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(84, 'AGUA PEQUEÑA', '1500', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(85, 'GASEOSA 250 ML', '1500', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(86, 'VITAMOON 1 ONZ', '6000', 0, 48, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(87, 'VITAMOON  2 ONZ', '12000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(88, 'VITAMOON 4 ONZ', '20000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(89, 'VITAMOON 8 ONZ', '45000', 0, 49, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(90, 'HEINEKEN', '7000', 0, 127, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(91, 'ALKA-SELTZER', '2000', 0, 0, 49, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(92, 'IBUPROFENO', '1500', 0, 8, 10, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(93, 'PAPEL HIGIENICO', '1', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(94, 'VIBRADOR BOLA', '40000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(95, 'POSTOBON 1-12', '3500', 0, 49, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(96, 'TAXY', '1', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(97, 'MANI', '4000', 0, 79, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(98, 'J PROTEX', '8000', 0, 48, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(99, 'BLOW POP', '16000', 0, 0, 6, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(100, 'CEPILLO DENTAL', '3000', 0, 6, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(101, 'TKT', '4500', 0, 90, 50, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(102, 'TRU', '4500', 0, 124, 300, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(103, 'KOLA ROMAN', '4000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(104, 'LIGTH LIMON', '3000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(105, 'ANDINA', '5000', 0, 230, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(106, 'THEMOON LUBRICANTE', '6000', 0, 50, 6, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(107, 'MASCARA', '33000', 0, 0, 3, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(108, 'LATIGO', '33000', 0, 1, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(109, 'VIBRADOR CLIMBLING', '160000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(110, 'ALOE VERA', '3500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(111, 'MILER LITE', '5000', 0, 165, 28, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(112, 'VIBRADOR U', '60000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(113, 'CERVEZA BUDWEISER', '5000', 0, 5, 48, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(114, 'TAMPON', '5000', 0, 211, 229, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(115, 'LA BEBIDA DE LOS DIOSES MIEL', '3000', 0, 50, 7, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(116, 'INTIBON', '2000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(117, 'SUPERCOCO', '500', 0, 0, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(118, 'VITAMOON ENERGY', '9000', 0, 32, 12, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(119, 'CB', '10000', 0, 275, 200, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(120, 'U DOBLE CABEZA ', '30000', 0, 50, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(121, 'FLECHA ANAL', '50000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(122, 'PLUG ANAL', '35000', 0, 50, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(123, 'PRESERVATIVO FUNDA', '30000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(124, 'ESPOSA', '60000', 0, 0, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(125, 'VIBRADOR HUEVO', '80000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(126, 'VIBRADOR PLEASURE', '80000', 0, 0, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(127, 'VIBRADOR QUEEN', '50000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(128, 'PLUG ANAL ', '80000', 0, 0, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(129, 'VIBRADOR QSDZ ', '80000', 0, 0, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(130, 'TODAY', '12000', 0, 47, 188, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(131, 'CHICHARRON', '2000', 0, 0, 50, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(132, 'TRIDENT PEQUEÑO', '1000', 0, 50, 0, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(133, 'VIBRADOR MASIVE', '80000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(134, 'VIBRADOR PEQUEÑO', '45000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(135, 'BARRILETE', '1000', 0, 32, 86, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(136, 'TROMPO', '22000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(137, 'OLD PAR', '145000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(138, 'BUCHANA', '155000', 0, 0, 3, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(139, 'ESPOSAS EROTICAS', '30000', 0, 0, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(140, 'LATIGO EROTICO', '15000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(141, 'BOLA CHINA EROTICA', '30000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(142, 'VIBRADOR ANAL ', '60000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(143, 'VIBRADOR PENE', '50000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(144, 'VIBRADOR VAGINAL', '15000', 0, 50, 1, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(145, 'ANILLO VIBRADOR', '15000', 0, 50, 3, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(146, 'SEXLAY PENE', '25000', 0, 50, 2, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(147, 'LITRO COCACOLA', '5000', 0, 15, 48, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(148, 'HALL PEQUEÑO', '1000', 0, 57, 83, '2025-11-10 04:45:25', '2025-11-10 04:45:25', 1),
	(149, 'MONSTER', '15000', 0, 64, 25, '2025-11-10 04:45:25', '2025-12-16 17:37:09', 1);

-- Volcando estructura para tabla mmama.proveedor
CREATE TABLE IF NOT EXISTS `proveedor` (
  `id` int(20) NOT NULL AUTO_INCREMENT,
  `nit` varchar(20) NOT NULL DEFAULT '0',
  `nombre` varchar(50) NOT NULL,
  `direccion` varchar(50) NOT NULL DEFAULT '0',
  `telefono` varchar(15) NOT NULL DEFAULT '0',
  `activo` int(2) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`) USING BTREE
) ENGINE=MyISAM AUTO_INCREMENT=39 DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- Volcando datos para la tabla mmama.proveedor: 26 rows
/*!40000 ALTER TABLE `proveedor` DISABLE KEYS */;
INSERT INTO `proveedor` (`id`, `nit`, `nombre`, `direccion`, `telefono`, `activo`) VALUES
	(1, '901204597', 'drONLY NK', 'CRA 44 nO 75-50', '3356533', 1),
	(2, '3', 'Coca-Colas', 'calle 30 con 21', '25487', 1),
	(3, '497331819', 'COMERCIALIZADORA DIANA ', 'CARREARA 22 3 47c-05', '3796914', 0),
	(4, '8', 'Ferreteria', '', '', 0),
	(5, '10', 'Postobon S.A 890903939-5', 'calle 52 47-42EDF COLTEJER', '3190007', 0),
	(6, '890113385', 'ALMACEN EL INGENIERO', 'CALLE 67 NO 44-08', '3609507', 0),
	(8, '22368881', 'Distribuidora Beverage Deilverey', 'calle 53 B 48-18', '3333333', 0),
	(12, '9009563184', 'MATERIALES PEREA A SU SERVICIOS S.A.S', 'CRA 26 N 119 - 87', '3620991', 1),
	(14, '830040709', 'Comercializadora Nacional SAS Ltda', 'calle 110 No 9-25 piso 4', '5895111', 1),
	(16, '124832', 'TRIPLE A', 'Kra 5', '55555', 1),
	(17, '9003833858', 'megatiendas', 'cr43con58', '', 0),
	(18, '1', 'LUNAMOTEL', '', '', 0),
	(19, '22', 'JUGUETES SEXY', '', '3012816305', 0),
	(20, '9003410860', 'COMERCIAL NUTRESA', 'CALLE 31 # 6B-30', '01800052115', 0),
	(22, '57965116', 'EL DIVINO NINO ', 'CR 40#32-25', '3792772', 0),
	(23, '9005271591', 'ANDINA DEL ATLANTICO S.A.S', 'PARQ IND. MARISOL VIA 40 # 71-197', '3202010', 0),
	(24, '722539398', 'COCA-COLA RUBENDARIOJIMENES', 'CALLE30 20-10 ', '3475199', 0),
	(27, '8901016912', 'GASES DEL CARIBE', 'CR 54 SIMON B', '164', 1),
	(29, '3174003861', 'PS MAX CARIBE S.A.S', 'CR 38 # 116-119', '3183958', 1),
	(30, '70383173', 'plastigiraldo la 43', '', '', 0),
	(31, '100', 'noraima peraza', '', '', 0),
	(34, '00023', 'Xion', 'Calle 45', '32289076', 1),
	(35, '001258', 'SUMISTROS AX', 'cALLE', '300', 1),
	(36, '696969', 'SEIS', 'cALLE 6', '6666666', 1),
	(37, '00100100', 'CERO INCo', 'calle 30', '300', 1),
	(38, '66666', 'ssssss', 'Calle s', '6666', 1);
/*!40000 ALTER TABLE `proveedor` ENABLE KEYS */;

-- Volcando estructura para tabla mmama.regimen
CREATE TABLE IF NOT EXISTS `regimen` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `descripcion` text DEFAULT NULL,
  `activo` int(11) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_regimen_id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.regimen: ~2 rows (aproximadamente)
INSERT INTO `regimen` (`id`, `nombre`, `descripcion`, `activo`, `fecha_creacion`) VALUES
	(1, 'Común', 'No se si paga o no IVA', 1, '2025-12-04 04:08:14'),
	(2, 'Simplificado', 'Simples', 1, '2025-12-05 04:36:18');

-- Volcando estructura para tabla mmama.reportes_programados
CREATE TABLE IF NOT EXISTS `reportes_programados` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `job_id` varchar(255) NOT NULL COMMENT 'ID único del job en APScheduler',
  `id_usuario` int(11) NOT NULL COMMENT 'Usuario que creó el reporte',
  `tipo_reporte` varchar(50) NOT NULL COMMENT 'Tipo: gastos_varios, ventas, productos, etc.',
  `frecuencia` varchar(20) NOT NULL COMMENT 'Frecuencia: diario, semanal, quincenal, mensual',
  `hora` varchar(5) NOT NULL COMMENT 'Hora de envío HH:MM',
  `emails` text NOT NULL COMMENT 'JSON array de emails destinatarios',
  `configuracion` text DEFAULT NULL COMMENT 'JSON con filtros adicionales',
  `activo` tinyint(1) NOT NULL DEFAULT 1 COMMENT 'Si está activo o pausado',
  `fecha_creacion` datetime NOT NULL,
  `fecha_actualizacion` datetime NOT NULL,
  `ultima_ejecucion` datetime DEFAULT NULL COMMENT 'Última vez que se ejecutó',
  `proxima_ejecucion` datetime DEFAULT NULL COMMENT 'Próxima ejecución programada',
  PRIMARY KEY (`id`),
  UNIQUE KEY `job_id` (`job_id`),
  UNIQUE KEY `job_id_2` (`job_id`),
  KEY `idx_job_id` (`job_id`),
  KEY `idx_usuario` (`id_usuario`),
  KEY `idx_activo` (`activo`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla mmama.reportes_programados: ~3 rows (aproximadamente)
INSERT INTO `reportes_programados` (`id`, `job_id`, `id_usuario`, `tipo_reporte`, `frecuencia`, `hora`, `emails`, `configuracion`, `activo`, `fecha_creacion`, `fecha_actualizacion`, `ultima_ejecucion`, `proxima_ejecucion`) VALUES
	(2, 'reporte_2_gastos_varios_diario_1766726936', 2, 'gastos_varios', 'diario', '08:05', '["ledis.cueto@gmail.com"]', NULL, 1, '2025-12-26 05:28:56', '2025-12-27 07:48:06', NULL, NULL),
	(4, 'reporte_2_gastos_varios_semanal_1766775223', 2, 'gastos_varios', 'semanal', '14:00', '["atencioa@gmail.com", "ledis.cueto@gmail.com"]', NULL, 1, '2025-12-26 18:53:43', '2025-12-27 07:47:59', NULL, NULL),
	(5, 'reporte_2_arqueos_diario_1766821652', 2, 'arqueos', 'diario', '10:02', '["atencioa@gmail.com"]', NULL, 1, '2025-12-27 07:47:32', '2025-12-27 07:48:11', NULL, '2025-12-27 10:02:00');

-- Volcando estructura para tabla mmama.tipo_gasto
CREATE TABLE IF NOT EXISTS `tipo_gasto` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  `activo` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `ix_tipo_gasto_id` (`id`),
  KEY `ix_tipo_gasto_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.tipo_gasto: ~1 rows (aproximadamente)
INSERT INTO `tipo_gasto` (`id`, `nombre`, `fecha_creacion`, `activo`) VALUES
	(1, 'ACPM', '2025-11-18 02:28:44', 1),
	(2, 'General', '2025-11-18 02:45:40', 1);

-- Volcando estructura para tabla mmama.tipo_habitacion
CREATE TABLE IF NOT EXISTS `tipo_habitacion` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL DEFAULT '',
  `precios` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`precios`)),
  `fecha_creacion` datetime NOT NULL,
  `fecha_actualizacion` datetime DEFAULT NULL,
  `activo` int(2) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.tipo_habitacion: ~4 rows (aproximadamente)
INSERT INTO `tipo_habitacion` (`id`, `nombre`, `precios`, `fecha_creacion`, `fecha_actualizacion`, `activo`) VALUES
	(1, 'Sin parqueadero', '{"68": 20000, "128": 25000, "188": 32000, "248": 39000, "308": 46000, "368": 53000, "428": 60000, "488": 67000, "548": 74000, "608": 81000, "668": 88000, "728": 95000, "788": 102000, "848": 109000, "908": 116000, "968": 123000, "1028": 130000, "1088": 137000, "1148": 144000}', '2025-11-09 05:38:26', '2025-12-13 18:16:19', 1),
	(2, 'Con parqueadero', '{"128": 30000, "188": 37000, "248": 44000, "308": 51000, "368": 58000, "428": 65000, "488": 72000, "548": 79000, "608": 86000, "668": 93000, "728": 100000, "788": 107000, "848": 114000, "908": 121000, "968": 128000, "1028": 135000, "1088": 142000, "1148": 149000, "1208": 156000, "1268": 163000, "1328": 170000}', '2025-11-09 06:20:44', '2025-11-09 06:38:01', 1),
	(3, 'MiniSuite', '{"128": 35000, "188": 42000, "148": 49000, "308": 56000, "368": 65000, "428": 72000, "488": 79000,	"548": 86000, "608": 93000, "668": 100000, "728": 107000, "788": 114000}', '2025-11-09 06:20:44', '2025-11-09 06:38:01', 1),
	(4, 'Presidencial', '{"128": 50000, "188": 60000, "248": 70000, "308": 80000, "368": 90000, "428": 100000, "488": 110000, "548": 120000, 	"608": 130000, "668": 140000, "728": 150000, "788": 160000, "848": 170000, "908": 180000, "968": 190000}', '2025-11-09 06:20:44', '2025-11-09 06:38:01', 1);

-- Volcando estructura para tabla mmama.usuarios
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `activo` tinyint(1) DEFAULT NULL,
  `fecha_creacion` datetime DEFAULT NULL,
  `perfil_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ix_usuarios_email` (`email`),
  KEY `ix_usuarios_id` (`id`),
  KEY `fk_usuario_perfil` (`perfil_id`),
  CONSTRAINT `fk_usuario_perfil` FOREIGN KEY (`perfil_id`) REFERENCES `perfiles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.usuarios: ~2 rows (aproximadamente)
INSERT INTO `usuarios` (`id`, `nombre`, `email`, `password_hash`, `activo`, `fecha_creacion`, `perfil_id`) VALUES
	(2, 'atencio alfonso', 'atencio@gmail.com', '$2b$12$FoPp/3aV5r8GsBqN47XlD.i8zuHb.5ggvtHIhWyfK3nSlPYcZ5zMu', 1, '2025-10-21 02:13:59', 1),
	(3, 'Laura Lopezx', 'lopez@gmail.com', '$2b$12$suCN1hW98dI2Aq4HtV1ZCuza22ocgcJ.jsb0TMAx6phcmBxa7i0Ly', 1, '2025-12-08 14:18:25', 1),
	(4, 'Misael', 'misael@gmail.com', '$2b$12$/poiF4BtfLZy59kDk9rSfuQERbYifWAvexPoXCfOCWJSuHmouF6sW', 1, '2025-12-27 15:59:12', 2);

-- Volcando estructura para tabla mmama.venta
CREATE TABLE IF NOT EXISTS `venta` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_habitacion` int(11) NOT NULL,
  `invoice_number` int(11) NOT NULL,
  `entry_time` time NOT NULL,
  `exit_time` time NOT NULL,
  `duration_minutes` int(11) NOT NULL,
  `hourly_rate` decimal(10,2) NOT NULL,
  `products_total` decimal(10,2) DEFAULT 0.00,
  `total` decimal(10,2) NOT NULL,
  `efectivo` decimal(10,2) NOT NULL DEFAULT 0.00,
  `nequi` decimal(10,2) NOT NULL DEFAULT 0.00,
  `datafono` decimal(10,2) NOT NULL DEFAULT 0.00,
  `amanecida_activa` tinyint(1) DEFAULT 0,
  `arqueo` int(11) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `id_habitacion` (`id_habitacion`),
  KEY `idx_invoice` (`invoice_number`),
  KEY `idx_venta_fecha` (`created_at`,`id_habitacion`),
  CONSTRAINT `venta_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.venta: ~19 rows (aproximadamente)
INSERT INTO `venta` (`id`, `id_habitacion`, `invoice_number`, `entry_time`, `exit_time`, `duration_minutes`, `hourly_rate`, `products_total`, `total`, `efectivo`, `nequi`, `datafono`, `amanecida_activa`, `arqueo`, `created_at`) VALUES
	(52, 5, 99616, '12:00:24', '23:42:59', 702, 30000.00, 0.00, 30000.00, 30000.00, 0.00, 0.00, NULL, 1, '2025-11-26 09:43:00'),
	(53, 2, 51445, '23:43:18', '23:43:26', 0, 20000.00, 13000.00, 33000.00, 33000.00, 0.00, 0.00, NULL, 1, '2025-11-26 09:43:27'),
	(54, 3, 28386, '08:54:00', '10:33:53', 99, 68000.00, 7000.00, 75000.00, 75000.00, 0.00, 0.00, NULL, 1, '2025-11-26 20:33:54'),
	(55, 5, 20225, '10:53:07', '21:18:13', 625, 30000.00, 0.00, 30000.00, 30000.00, 0.00, 0.00, NULL, 1, '2025-11-27 07:18:14'),
	(56, 4, 47517, '11:39:54', '21:21:02', 582, 55000.00, 0.00, 55000.00, 55000.00, 0.00, 0.00, NULL, 1, '2025-11-27 07:21:03'),
	(57, 2, 91024, '02:11:05', '02:11:12', 0, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 1, '2025-11-27 12:11:13'),
	(58, 2, 79659, '16:08:25', '16:08:31', 0, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 1, '2025-11-29 02:08:32'),
	(59, 2, 75465, '01:54:29', '01:55:03', 1, 20000.00, 0.00, 20000.00, 8000.00, 12000.00, 0.00, NULL, 1, '2025-11-29 11:55:03'),
	(60, 3, 91454, '01:48:00', '16:16:26', 868, 68000.00, 0.00, 68000.00, 68000.00, 0.00, 0.00, NULL, 2, '2025-12-03 02:16:26'),
	(61, 1, 17853, '21:20:47', '21:21:22', 1, 20000.00, 0.00, 20000.00, 0.00, 15000.00, 5000.00, NULL, 2, '2025-12-03 07:21:23'),
	(62, 3, 88211, '01:08:14', '14:56:50', 828, 30000.00, 0.00, 30000.00, 30000.00, 0.00, 0.00, NULL, 3, '2025-12-05 00:56:50'),
	(63, 1, 61794, '18:32:58', '18:33:13', 1, 20000.00, 0.00, 20000.00, 1000.00, 15000.00, 4000.00, NULL, 4, '2025-12-05 04:33:14'),
	(64, 1, 76712, '17:26:59', '17:33:52', 7, 20000.00, 0.00, 20000.00, 0.00, 10000.00, 10000.00, NULL, 4, '2025-12-09 03:33:53'),
	(65, 2, 68747, '11:21:14', '00:01:49', 760, 30000.00, 0.00, 30000.00, 30000.00, 0.00, 0.00, NULL, 4, '2025-12-11 10:01:50'),
	(66, 5, 46738, '15:04:35', '15:05:35', 1, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 4, '2025-12-14 01:05:35'),
	(67, 5, 68781, '15:14:57', '15:15:52', 1, 68000.00, 0.00, 68000.00, 68000.00, 0.00, 0.00, NULL, 4, '2025-12-14 01:15:52'),
	(68, 5, 12009, '15:23:42', '15:25:50', 2, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 4, '2025-12-14 01:25:50'),
	(69, 4, 61482, '14:18:24', '15:36:17', 78, 25000.00, 0.00, 25000.00, 25000.00, 0.00, 0.00, NULL, 4, '2025-12-14 01:36:17'),
	(70, 2, 20722, '11:19:48', '00:07:01', 768, 107000.00, 47000.00, 154000.00, 154000.00, 0.00, 0.00, NULL, 4, '2025-12-15 10:07:01'),
	(71, 3, 47139, '14:18:21', '00:07:21', 589, 86000.00, 0.00, 86000.00, 86000.00, 0.00, 0.00, NULL, 4, '2025-12-15 10:07:21'),
	(72, 1, 27113, '11:17:18', '00:07:26', 770, 107000.00, 0.00, 107000.00, 107000.00, 0.00, 0.00, NULL, 4, '2025-12-15 10:07:27'),
	(73, 5, 72677, '00:06:21', '12:26:42', 740, 102000.00, 0.00, 102000.00, 102000.00, 0.00, 0.00, NULL, 4, '2025-12-16 22:26:43'),
	(74, 1, 26034, '13:58:49', '13:59:37', 1, 30000.00, 8000.00, 38000.00, 38000.00, 0.00, 0.00, NULL, 4, '2025-12-17 23:59:38'),
	(75, 1, 13662, '00:36:32', '09:30:32', 534, 68000.00, 0.00, 68000.00, 68000.00, 0.00, 0.00, NULL, 4, '2025-12-20 19:30:33'),
	(76, 4, 45759, '16:00:59', '16:01:21', 1, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 4, '2025-12-28 02:01:22'),
	(77, 1, 60668, '02:33:23', '16:07:20', 814, 114000.00, 0.00, 114000.00, 114000.00, 0.00, 0.00, NULL, 4, '2025-12-28 02:07:21'),
	(78, 14, 89752, '12:17:43', '12:17:59', 0, 20000.00, 0.00, 20000.00, 20000.00, 0.00, 0.00, NULL, 5, '2025-12-28 22:17:59');

-- Volcando estructura para tabla mmama.venta_producto
CREATE TABLE IF NOT EXISTS `venta_producto` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `id_venta` int(11) NOT NULL,
  `product_code` varchar(50) NOT NULL,
  `product_description` varchar(255) DEFAULT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_venta_producto_composite` (`id_venta`,`product_code`),
  CONSTRAINT `venta_producto_ibfk_1` FOREIGN KEY (`id_venta`) REFERENCES `venta` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- Volcando datos para la tabla mmama.venta_producto: ~14 rows (aproximadamente)
INSERT INTO `venta_producto` (`id`, `id_venta`, `product_code`, `product_description`, `quantity`, `unit_price`, `subtotal`) VALUES
	(19, 53, '3', 'Coco cola', 2, 4000.00, 8000.00),
	(20, 53, '1', 'Condon', 1, 5000.00, 5000.00),
	(21, 54, '3', 'Coco cola', 1, 4000.00, 4000.00),
	(22, 54, '4', 'Agua 400 ml', 1, 3000.00, 3000.00),
	(23, 70, '10', 'SANITARIAS TOALLAS', 1, 2000.00, 2000.00),
	(24, 70, '3', 'POSTOBON PERSONAL', 3, 3000.00, 9000.00),
	(25, 70, '4', 'BOM BOM BUM', 3, 1000.00, 3000.00),
	(26, 70, '6', 'SALCHICHA LATA', 1, 5000.00, 5000.00),
	(27, 70, '7', 'GALLETAS', 4, 1000.00, 4000.00),
	(28, 70, '8', 'DE TODITO ', 5, 4000.00, 20000.00),
	(29, 70, '9', 'PRESERVATIVOS 3X1', 1, 4000.00, 4000.00),
	(30, 74, '1', 'COCA COLA 350', 1, 4000.00, 4000.00),
	(31, 74, '3', 'POSTOBON PERSONAL', 1, 3000.00, 3000.00),
	(32, 74, '4', 'BOM BOM BUM', 1, 1000.00, 1000.00);

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
