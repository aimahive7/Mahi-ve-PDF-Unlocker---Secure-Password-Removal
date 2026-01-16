"""
Secure PDF Unlocker API
========================
FastAPI backend for unlocking password-protected PDFs.
"""

import os
import uuid
import tempfile
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pypdf import PdfReader, PdfWriter


# Configuration
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
TEMP_DIR = Path(tempfile.gettempdir()) / "pdf_unlocker"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create temp directory on startup, cleanup on shutdown."""
    TEMP_DIR.mkdir(exist_ok=True)
    yield
    # Cleanup
    for f in TEMP_DIR.glob("*.pdf"):
        try:
            f.unlink()
        except:
            pass


app = FastAPI(title="Mahi-ve PDF Unlocker API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


def cleanup_file(path: str):
    """Delete file after response is sent."""
    try:
        os.unlink(path)
    except:
        pass


@app.get("/")
async def root():
    return {"status": "ok"}


@app.get("/api/disclaimer")
async def get_disclaimer():
    return {"disclaimer": "Use only on files you own or have permission to unlock."}


@app.post("/api/unlock")
async def unlock_pdf(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    password: str = Form(...)
):
    """Unlock a password-protected PDF."""
    
    # Validate extension
    if not file.filename or not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files allowed.")
    
    # Read content
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 50MB).")
    
    # Create temp directory if needed
    TEMP_DIR.mkdir(exist_ok=True)
    
    # Save input file
    input_path = TEMP_DIR / f"input_{uuid.uuid4().hex}.pdf"
    output_path = TEMP_DIR / f"output_{uuid.uuid4().hex}.pdf"
    
    try:
        # Write input file
        with open(input_path, 'wb') as f:
            f.write(content)
        
        # Open and decrypt PDF
        try:
            reader = PdfReader(str(input_path))
            
            if not reader.is_encrypted:
                raise HTTPException(status_code=400, detail="PDF is not password-protected.")
            
            # Try to decrypt
            decrypt_result = reader.decrypt(password)
            if decrypt_result == 0:
                raise HTTPException(status_code=401, detail="Incorrect password.")
            
            # Create unlocked PDF
            writer = PdfWriter()
            
            # Copy all pages
            for page in reader.pages:
                writer.add_page(page)
            
            # Write output
            with open(output_path, 'wb') as f:
                writer.write(f)
            
        except HTTPException:
            raise
        except Exception as e:
            if "password" in str(e).lower() or "decrypt" in str(e).lower():
                raise HTTPException(status_code=401, detail="Incorrect password.")
            raise HTTPException(status_code=500, detail=f"PDF processing error: {str(e)}")
        
        finally:
            # Clean up input file
            try:
                input_path.unlink()
            except:
                pass
        
        # Get output filename
        original_name = Path(file.filename).stem
        download_name = f"{original_name}_unlocked.pdf"
        
        # Schedule cleanup of output file after response
        background_tasks.add_task(cleanup_file, str(output_path))
        
        # Return file
        return FileResponse(
            path=str(output_path),
            filename=download_name,
            media_type="application/pdf"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        # Cleanup on error
        for p in [input_path, output_path]:
            try:
                p.unlink()
            except:
                pass
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
