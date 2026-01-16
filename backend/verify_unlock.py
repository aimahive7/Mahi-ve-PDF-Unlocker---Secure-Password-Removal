from pypdf import PdfReader, PdfWriter
import io

print("--- STARTING VERIFICATION ---")

# 1. Create a dummy PDF
writer = PdfWriter()
writer.add_blank_page(width=100, height=100)
original_bytes = io.BytesIO()
writer.write(original_bytes)
original_bytes.seek(0)
print("1. Created dummy PDF")

# 2. Encrypt it with password 'test'
reader = PdfReader(original_bytes)
writer_encrypted = PdfWriter()
writer_encrypted.append_pages_from_reader(reader)
writer_encrypted.encrypt("test")
encrypted_bytes = io.BytesIO()
writer_encrypted.write(encrypted_bytes)
encrypted_bytes.seek(0)

# Verify it is encrypted
check_reader = PdfReader(encrypted_bytes)
print(f"2. Encrypted PDF created. is_encrypted = {check_reader.is_encrypted}")

# 3. Simulate Backend Unlock Process
print("3. Attempting unlock using backend logic...")
try:
    # Decrypt
    check_reader.decrypt("test")
    
    # Create NEW writer (this is the key step)
    writer_unlocked = PdfWriter()
    
    # Copy pages
    for page in check_reader.pages:
        writer_unlocked.add_page(page)
        
    unlocked_output = io.BytesIO()
    writer_unlocked.write(unlocked_output)
    unlocked_output.seek(0)
    
    # 4. Verify Result
    final_reader = PdfReader(unlocked_output)
    print(f"4. Result generated. is_encrypted = {final_reader.is_encrypted}")
    
    if not final_reader.is_encrypted:
        print("\n✅ VERIFICATION SUCCESSFUL")
        print("The generated file has NO password protection.")
    else:
        print("\n❌ VERIFICATION FAILED")

except Exception as e:
    print(f"❌ Error: {e}")
