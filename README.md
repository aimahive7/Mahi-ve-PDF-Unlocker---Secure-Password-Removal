# PDF Unlocker - Secure Web Application

A full-stack web application to unlock password-protected PDF files securely.

## 🔒 Features

- **Secure Processing**: Files processed in memory, auto-deleted after use
- **No Storage**: Passwords and files are never stored
- **Modern UI**: Dark theme with glassmorphism design
- **Legal Compliance**: Disclaimer required before use

## 📁 Project Structure

```
109/
├── backend/
│   ├── main.py           # FastAPI server
│   └── requirements.txt  # Python dependencies
├── frontend/
│   ├── index.html        # Main HTML file
│   ├── styles.css        # Stylesheet
│   └── script.js         # Client-side logic
└── README.md
```

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Start server
uvicorn main:app --reload --port 8000
```

### 2. Frontend

Open `frontend/index.html` in your browser, or serve it:

```bash
cd frontend
python -m http.server 3000
```

Then visit: `http://localhost:3000`

## 🔐 Security Features

| Feature | Implementation |
|---------|---------------|
| File Size Limit | 50MB maximum |
| No Password Storage | Used in memory only |
| Auto Cleanup | Temp files deleted after processing |
| CORS | Configured for frontend origin |

## 🌐 Production Deployment

### Using HTTPS (Required for Production)

**Option 1: Nginx Reverse Proxy**

```nginx
server {
    listen 443 ssl;
    server_name yourdomain.com;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location /api {
        proxy_pass http://localhost:8000;
    }
    
    location / {
        root /path/to/frontend;
        index index.html;
    }
}
```

**Option 2: Deploy on Cloud Platforms**

- **Backend**: Deploy on Railway, Render, or AWS Lambda
- **Frontend**: Deploy on Vercel, Netlify, or GitHub Pages

### Environment Variables

Update `script.js` with your production API URL:

```javascript
const API_BASE_URL = 'https://your-api-domain.com';
```

## ⚖️ Legal Disclaimer

This tool should only be used to unlock PDFs that you:
- Own, OR
- Have explicit permission to unlock

Unauthorized access to password-protected documents may violate applicable laws.

## 📄 License

MIT License - Use responsibly and legally.
