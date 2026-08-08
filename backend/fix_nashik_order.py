import sys
path = 'app/algorithms/global_corrosion_model.py'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()
old = '''        # Nashik: moderate climate, cooler temps
        if 22 <= temperature <= 26 and 55 <= humidity <= 70 and chloride <= 30:
            return "nashik_inland"

        # Nagpur: hot semi-arid, dry inland
        if temperature >= 25 and humidity <= 60 and chloride <= 30:
            return "nagpur_inland"

        # Mumbai: coastal tropical
        if humidity >= 70 and temperature >= 25 and chloride >= 100:
            return "mumbai_coastal"

        # Pune: inland monsoon
        if 22 <= temperature <= 28 and 55 <= humidity <= 75 and chloride <= 100:
            return "pune_inland"'''
new = '''        # Nagpur: hot semi-arid, dry inland
        if temperature >= 25 and humidity <= 60 and chloride <= 30:
            return "nagpur_inland"

        # Mumbai: coastal tropical
        if humidity >= 70 and temperature >= 25 and chloride >= 100:
            return "mumbai_coastal"

        # Pune: inland monsoon
        if 22 <= temperature <= 28 and 55 <= humidity <= 75 and chloride <= 100:
            return "pune_inland"

        # Nashik: moderate climate, cooler temps (after Pune to avoid false match)
        if 22 <= temperature <= 26 and 55 <= humidity <= 70 and chloride <= 30:
            return "nashik_inland"'''
if old in content:
    content = content.replace(old, new)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(content)
    print('SUCCESS')
else:
    print('FAIL: pattern not found')
    idx = content.find('Nashik')
    if idx >= 0:
        print(content[idx:idx+400])
