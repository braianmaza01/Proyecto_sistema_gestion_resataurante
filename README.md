# 🍽️ SmashBurger - Sistema de Gestión de Restaurante

> Sistema completo para la administración de menús, pedidos, ventas y cierres de caja en restaurantes.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-6.x-47A248?style=flat&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue?style=flat)

---

## 📋 Tabla de Contenidos

- [✨ Características](#-características)
- [🛠️ Tecnologías](#-tecnologías)
- [📁 Estructura del Proyecto](#-estructura-del-proyecto)
- [🚀 Instalación y Configuración](#-instalación-y-configuración)
- [🔐 Roles de Usuario](#-roles-de-usuario)
- [📡 Endpoints de la API](#-endpoints-de-la-api)
- [🖥️ Uso del Frontend](#-uso-del-frontend)
- [🧪 Variables de Entorno](#-variables-de-entorno)
- [🔧 Desarrollo](#-desarrollo)
- [🚨 Solución de Problemas](#-solución-de-problemas)
- [🤝 Contribuir](#-contribuir)
- [📄 Licencia](#-licencia)

---

## ✨ Características

### 🔐 Autenticación y Autorización
- Login seguro con JWT (JSON Web Tokens)
- Encriptación de contraseñas con bcryptjs
- 4 roles de usuario con permisos diferenciados
- Protección de rutas por middleware

### 📦 Gestión de Menú
- CRUD completo de productos (Crear, Leer, Actualizar, Eliminar)
- Categorías: Entradas, Platos Principales, Bebidas, Postres
- Control de stock en tiempo real
- Activación/desactivación de disponibilidad
- Validación de campos en frontend y backend

### 🛒 Gestión de Pedidos
- 3 tipos de pedido: **Local**, **Retira**, **Delivery**
- Carrito de compras interactivo
- Cálculo automático de totales + costo de delivery
- Estados del pedido: `Pendiente` → `En preparación` → `Listo` → `Entregado`/`Cancelado`
- Restauración automática de stock al cancelar pedidos

### 💰 Ventas y Reportes
- Historial de ventas con filtros por tipo y estado
- Resumen financiero excluyendo pedidos cancelados
- Reporte imprimible con formato profesional
- Cierre de caja diario con archivado automático

### 🗄️ Cierre de Caja
- Generación de informe diario con totales por turno
- Archivado de métricas en colección `CashClosing`
- Limpieza automática de pedidos procesados
- Auditoría de acciones mediante logs

### 📊 Auditoría
- Registro automático de acciones críticas (CREATE, UPDATE, DELETE)
- Trazabilidad de quién hizo qué y cuándo
- Modelo `AuditLog` para consultas forenses

---

## 🛠️ Tecnologías

### Backend
| Tecnología | Versión | Propósito |
|-----------|---------|-----------|
| **Node.js** | 18+ | Entorno de ejecución |
| **Express** | 5.x | Framework web |
| **Mongoose** | 9.x | ODM para MongoDB |
| **bcryptjs** | 3.x | Hash de contraseñas |
| **jsonwebtoken** | 9.x | Autenticación JWT |
| **dotenv** | 17.x | Variables de entorno |
| **cors** | 2.x | Política de origen cruzado |

### Frontend
| Tecnología | Propósito |
|-----------|-----------|
| **HTML5** | Estructura semántica |
| **CSS3** | Estilos con variables y animaciones |
| **Vanilla JS** | Lógica del cliente sin frameworks |
| **Fetch API** | Comunicación con el backend |

### Base de Datos
- **MongoDB Atlas** (cloud) o local
- Colecciones: `User`, `MenuItem`, `Order`, `Sale`, `CashClosing`, `AuditLog`

---

## 📁 Estructura del Proyecto
