import os
import binascii
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
import requests
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)  # Allows your React frontend to talk to this Python backend

# Configuration for file uploads
UPLOAD_FOLDER = 'temp_uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def generate_hexdump(file_path, num_bytes=256):
    """Reads the first few bytes of a file and formats it like a professional hex editor."""
    try:
        with open(file_path, 'rb') as f:
            data = f.read(num_bytes)
        
        dump = ""
        for i in range(0, len(data), 16):
            chunk = data[i:i+16]
            hex_part = " ".join(f"{b:02x}" for b in chunk)
            ascii_part = "".join(chr(b) if 32 <= b <= 126 else "." for b in chunk)
            dump += f"{i:08x}  {hex_part:<48}  |{ascii_part}|\n"
        return dump
    except Exception as e:
        return f"Error generating hex dump: {str(e)}"

def extract_stego_lsb(file_path):
    """Extracts hidden text from the Least Significant Bit of the Red channel."""
    try:
        img = Image.open(file_path).convert('RGB')
        pixels = list(img.getdata())
        
        binary_data = ""
        for pixel in pixels:
            r = pixel[0]
            # Extract the least significant bit
            binary_data += str(r & 1)
            
            # Stop if we've read enough to find our flag (prevents crashing on massive images)
            if len(binary_data) > 8000: 
                break

        # Convert binary string to ASCII characters
        extracted_text = ""
        for i in range(0, len(binary_data), 8):
            byte = binary_data[i:i+8]
            char_code = int(byte, 2)
            if char_code == 0:  # Null byte means end of message
                break
            extracted_text += chr(char_code)
            
        return extracted_text if extracted_text else "No LSB steganography detected."
    except Exception as e:
        return f"File is not a valid image or extraction failed. Error: {str(e)}"

@app.route('/api/analyze', methods=['POST'])
def analyze_file():
    if 'file' not in request.files:
        return jsonify({"error": "No file part"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400

    if file:
        filename = secure_filename(file.filename)
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)

        # 1. Gather Metadata
        file_stats = os.stat(file_path)
        metadata = {
            "File Name": filename,
            "File Size": f"{file_stats.st_size} bytes",
            "File Type": "Image" if filename.lower().endswith(('.png', '.jpg', '.jpeg')) else "Binary/Unknown",
            "Created Date": datetime.fromtimestamp(file_stats.st_ctime).strftime('%Y-%m-%d %H:%M:%S UTC'),
            "Modified Date": datetime.fromtimestamp(file_stats.st_mtime).strftime('%Y-%m-%d %H:%M:%S UTC')
        }

        # 2. Get Hexdump
        hexdump = generate_hexdump(file_path)

        # 3. Get Stego (Only run if it's an image)
        stego = ""
        if metadata["File Type"] == "Image":
            stego = extract_stego_lsb(file_path)

        # Clean up the temp file
        os.remove(file_path)

        return jsonify({
            "metadata": metadata,
            "hexdump": hexdump,
            "stego": stego
        })

@app.route('/api/osint', methods=['POST'])
def osint_query():
    data = request.json
    target_ip = data.get('target')
    
    if not target_ip:
        return jsonify({"error": "No target provided"}), 400

    # !!! WARNING: PASTE YOUR VIRUSTOTAL API KEY HERE !!!
    VT_API_KEY = "2a08fe75b9462e1f87db62728347676acf507bd8868cb66b494a741c541e8290" 
    

    url = f"https://www.virustotal.com/api/v3/ip_addresses/{target_ip}"
    headers = {
        "accept": "application/json",
        "x-apikey": VT_API_KEY
    }

    try:
        response = requests.get(url, headers=headers)
        if response.status_code == 200:
            vt_data = response.json()
            stats = vt_data['data']['attributes']['last_analysis_stats']
            owner = vt_data['data']['attributes'].get('as_owner', 'Unknown')
            country = vt_data['data']['attributes'].get('country', 'Unknown')
            
            return jsonify({
                "status": "success",
                "malicious": stats['malicious'],
                "harmless": stats['harmless'],
                "suspicious": stats['suspicious'],
                "owner": owner,
                "country": country
            })
        else:
            return jsonify({"error": f"VirusTotal API Error: {response.status_code}"})
    except Exception as e:
        return jsonify({"error": str(e)})

if __name__ == '__main__':
    app.run(debug=True, port=5005)