import json

file_path = 'todas_las_bd_simulador.json'
with open(file_path, 'r', encoding='utf-8') as f:
    text = f.read()

# Let's find the last valid structure
idx = text.rfind('    }')
if idx != -1:
    text = text[:idx+5] + '\n  ]\n}'

try:
    data = json.loads(text)
    # Save a clean version inside src/data
    with open('src/data/master_db.json', 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    # Update the original file to be parsed safely as well
    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print("¡Archivos arreglados exitosamente!")
except Exception as e:
    print(f"Error parseando: {e}")
