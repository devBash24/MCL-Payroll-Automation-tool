# Payroll Automation Tool

A desktop application that automates employee payroll processing by importing data from existing systems, calculating employee details, and populating standardized forms. This tool reduces a multi-day manual task to under 30 minutes.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/python-3.9+-blue.svg)
![React](https://img.shields.io/badge/react-18.2-blue.svg)
![Electron](https://img.shields.io/badge/electron-22.3-blue.svg)

## 📸 Screenshot

![Payroll Automation Tool Home Page](image_one.png)

## 🚀 Features

- **Automated Data Import**: Parse employee pension data from CSV/Excel files with intelligent format detection
- **Certificate Management**: Track and manage employee certificate numbers with validation
- **Sagicor Form Automation**: Automatically populate Sagicor contribution forms using Excel automation
- **Error Detection**: Identify mismatches in voluntary percentages and missing certificates
- **Bulk Operations**: Import/export employee data in bulk via Excel templates
- **Real-time Processing**: Live progress updates during form processing with SSE streaming
- **Settings Management**: Configurable employer/employee rates and file paths
- **Modern UI**: Clean, responsive interface built with React and Tailwind CSS

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Development](#development)
- [Building](#building)
- [API Reference](#api-reference)
- [Contributing](#contributing)
- [License](#license)

## 🔧 Prerequisites

### Required

- **Node.js** 16+ and npm
- **Python** 3.9+
- **Microsoft Excel** (Windows only, required for Sagicor form automation)

### Python Virtual Environment (Recommended)

```bash
python -m venv .venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # macOS/Linux
```

## 📦 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd payroll-automation-tool
```

### 2. Install Python dependencies

```bash
pip install -r requirements.txt
```

### 3. Install Node.js dependencies

```bash
npm install
```

## 🎯 Usage

### Development Mode

Run both the frontend and backend in development mode:

```bash
# Terminal 1: Start the backend server
python backend/app.py

# Terminal 2: Start the frontend + Electron
npm run dev
```

### Production Mode

Build and run the packaged application:

```bash
npm run dist
```

The built application will be available in `%LOCALAPPDATA%\proto-build`.

## 🏗️ Architecture

### Technology Stack

#### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **Axios** - HTTP client

#### Backend
- **Flask** - Python web framework
- **Flask-CORS** - Cross-origin resource sharing
- **Waitress** - Production WSGI server
- **Pandas** - Data manipulation and analysis
- **xlwings** - Excel automation (Windows)

#### Desktop
- **Electron** - Cross-platform desktop app framework
- **electron-builder** - Application packaging

### Application Flow

```
┌─────────────────┐
│   Electron UI   │
│   (React App)   │
└────────┬────────┘
         │ HTTP/REST
         ▼
┌─────────────────┐
│  Flask Backend  │
│   (Python API)  │
└────────┬────────┘
         │
    ┌────┴─────┐
    ▼          ▼
┌────────┐ ┌─────────┐
│  JSON  │ │  Excel  │
│ Store  │ │  Files  │
└────────┘ └─────────┘
```

## 📁 Project Structure

```
payroll-automation-tool/
├── backend/
│   ├── app.py                    # Flask application and API routes
│   ├── services/
│   │   ├── settings.py          # Settings management
│   │   └── store.py             # JSON employee data store
│   └── utils/
│       ├── parse_csv.py         # CSV/Excel parsing utilities
│       ├── process_sagicor.py   # Sagicor form automation
│       └── employee.py          # Employee data models
├── electron/
│   ├── main.cjs                 # Electron main process
│   ├── preload.cjs             # Preload scripts
│   └── splash.html             # Loading screen
├── src/
│   ├── views/                   # Main application views
│   │   ├── dashboard.tsx       # Dashboard with statistics
│   │   ├── wizard.tsx          # Payroll processing wizard
│   │   ├── certificates.tsx    # Certificate management
│   │   ├── settings.tsx        # Application settings
│   │   └── help.tsx            # Help documentation
│   ├── components/              # Reusable UI components
│   │   ├── navigation/         # Sidebar and navbar
│   │   ├── certificate/        # Certificate CRUD components
│   │   ├── wizard/             # Payroll wizard components
│   │   └── ui/                 # Generic UI components
│   ├── context/                # React context providers
│   │   ├── appContext.tsx      # Global app state
│   │   ├── payrollContext.tsx  # Payroll wizard state
│   │   └── toastContext.tsx    # Toast notifications
│   ├── hooks/                  # Custom React hooks
│   └── types/                  # TypeScript type definitions
├── resources/
│   └── data/                   # Application data files
│       ├── employees.json      # Employee database
│       ├── settings.json       # User settings
│       └── logs.txt           # Application logs
├── package.json                # Node.js dependencies
├── requirements.txt            # Python dependencies
├── vite.config.ts             # Vite configuration
└── tailwind.config.cjs        # Tailwind CSS configuration
```

## 💻 Development

### Backend Development

The Flask backend provides RESTful API endpoints:

```python
# Start backend in development mode
python backend/app.py
```

Backend will automatically:
- Find an available port (default: 5001)
- Create necessary data directories
- Initialize settings and employee store

### Frontend Development

```bash
# Run Vite dev server
npm run dev
```

The development server includes:
- Hot module replacement (HMR)
- TypeScript type checking
- Tailwind CSS compilation

### Code Quality

```bash
# Find unused components
npm run scripts/findUnusedComponents.js
```

## 📦 Building

### Backend Bundle

Create standalone Python executable:

```bash
npm run backend:bundle
```

This uses PyInstaller to create a self-contained backend executable in `backend/dist/`.

### Full Application Build

```bash
# Build for distribution
npm run dist

# Build directory only (faster, for testing)
npm run dist:dir
```

The build process:
1. Bundles the Python backend with PyInstaller
2. Builds the React frontend with Vite
3. Packages everything with electron-builder

## 📡 API Reference

### Employee Management

```http
GET    /api/employees              # Get all employees
PUT    /api/employees              # Replace all employees
POST   /api/employees/bulk-import  # Import from Excel/JSON
GET    /api/employees/template     # Download Excel template
GET    /api/employees/export       # Export to Excel
```

### Payroll Processing

```http
POST   /api/parse-csv              # Parse pension data from CSV/Excel
POST   /api/process-sagicor        # Process single Sagicor form
POST   /api/process-sagicor/stream # Process with real-time progress (SSE)
```

### Settings

```http
GET    /api/settings               # Get current settings
PUT    /api/settings               # Update settings
```

### Health Check

```http
GET    /api/health                 # Backend health status
```

## 🔑 Key Components

### Payroll Wizard

The payroll wizard guides users through a multi-step process:

1. **Step 1**: Upload pension data (CSV/Excel)
2. **Step 2**: Review parsed employee data and calculations
3. **Step 3**: Select Sagicor forms to populate
4. **Step 4**: Process forms with live progress tracking
5. **Step 5**: Review results and handle errors

### Certificate Management

- Add/edit/delete employee certificates
- Bulk import from Excel templates
- Certificate format validation (V120-XXXXX pattern)
- Duplicate detection with normalization

### Settings

Configurable options:
- Minimum employee contribution rate
- Employer contribution rate
- Auto-save preferences
- Custom data file paths

## 🐛 Error Handling

The application provides comprehensive error handling:

- **Certificate Not Found**: Employee certificate missing from Sagicor form
- **Voluntary Mismatch**: Voluntary percentage differs from form (>0.5% tolerance)
- **Validation Errors**: Invalid certificate formats or duplicate entries
- **Excel Errors**: Missing Excel installation or file access issues

## 🔒 Data Storage

Employee data is stored in JSON format in the `resources/data/` directory:

- **employees.json**: Employee records with certificates
- **settings.json**: User preferences and rates
- **logs.txt**: Application error logs

Data is automatically migrated between app versions.

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Bash John**

## 🙏 Acknowledgments

- Built for streamlining payroll operations
- Designed to reduce manual data entry errors
- Optimized for Windows environments with Excel automation

---

**Note**: This application requires Microsoft Excel on Windows for Sagicor form automation features. The Excel application must be installed and properly licensed on the system where the backend runs.

