from PIL import Image

def rig_image(input_image_path, output_image_path, secret_message):
    print(f"Rigging {input_image_path} with secret payload...")
    img = Image.open(input_image_path).convert('RGB')
    pixels = list(img.getdata())
    
    # Convert our secret message into pure binary code
    binary_msg = ''.join([format(ord(char), '08b') for char in secret_message])
    
    new_pixels = []
    bit_index = 0
    
    for pixel in pixels:
        r, g, b = pixel
        
        # Inject our binary message into the Red channel's Least Significant Bit
        if bit_index < len(binary_msg):
            new_r = (r & ~1) | int(binary_msg[bit_index])
            new_pixels.append((new_r, g, b))
            bit_index += 1
        # Wipe the remaining bits clean so no garbage data prints after our message
        elif bit_index < 2000: 
            new_r = r & ~1
            new_pixels.append((new_r, g, b))
            bit_index += 1
        else:
            new_pixels.append((r, g, b))
                
    img.putdata(new_pixels)
    img.save(output_image_path)
    print(f"SUCCESS: Weaponized artifact saved as {output_image_path}!")

# This is the exact command that builds your test file
rig_image('decoy.png', 'suspicious_file.png', 'FLAG{AETHER_OSINT_CONFIRMED_1337}')