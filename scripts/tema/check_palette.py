#!/usr/bin/env python3
"""Finalize palette scale values & check WCAG contrast for key pairs."""

def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def L(hexs):
    h = hexs.lstrip('#')
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def contrast(a, b):
    la, lb = L(a), L(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

# ---- candidate scales ----
emerald = {  # -> BRAND BLUE (dari palet gambar)
    50: '#F0F5FA', 100: '#E2ECF6', 200: '#C4D9EE', 300: '#9DC2E3',
    400: '#6FA3D4', 500: '#4E88C2', 600: '#427AB5', 700: '#35629A',
    800: '#2B5080', 900: '#24426A', 950: '#16294A',
}
amber = {  # -> GOLD (dari palet gambar #F7DD7D)
    50: '#FEF9E7', 100: '#FCF0CE', 200: '#F9E5A6', 300: '#F7DD7D',
    400: '#EFCB5B', 500: '#E3B63C', 600: '#B78A21', 700: '#966E15',
    800: '#78590F', 900: '#5E440C', 950: '#372A07',
}
grape = {  # -> KELAS 9 violet-indigo (derivat cobalt)
    50: '#F4F3FC', 100: '#E9E6F8', 200: '#D4CFF1', 300: '#B7AFE6',
    400: '#948BE0', 500: '#756BD3', 600: '#5D55C0', 700: '#4B44A8',
    800: '#3C3787', 900: '#322E6D', 950: '#1F1C45',
}
slate_navy = {  # -> dark mode navy (hanya 700-950 di-remap)
    700: '#263A62', 800: '#1A2A4E', 900: '#101D3D', 950: '#0A1329',
}

print("=== BRAND (emerald remap) ===")
print(f"600 on white text      : {contrast('#FFFFFF', emerald[600]):.2f}  (need >=3 large / 4.5 small)")
print(f"700 on white text      : {contrast('#FFFFFF', emerald[700]):.2f}")
print(f"text-700 on white      : {contrast(emerald[700], '#FFFFFF'):.2f}")
print(f"text-700 on 100 (chip) : {contrast(emerald[700], emerald[100]):.2f}")
print(f"text-300 on 950 (dark) : {contrast(emerald[300], slate_navy[950]):.2f}")
print(f"text-400 on 900 (dark) : {contrast(emerald[400], slate_navy[900]):.2f}")

print("\n=== GOLD (amber remap) ===")
print(f"600 on white text      : {contrast('#FFFFFF', amber[600]):.2f}")
print(f"700 on white text      : {contrast('#FFFFFF', amber[700]):.2f}")
print(f"text-800 on 50         : {contrast(amber[800], amber[50]):.2f}")
print(f"text-700 on white      : {contrast(amber[700], '#FFFFFF'):.2f}")
print(f"text-300 on 950 (dark) : {contrast(amber[300], slate_navy[950]):.2f}")
print(f"text-400 on 900 (dark) : {contrast(amber[400], slate_navy[900]):.2f}")
print(f"PALETTE gold on navy   : {contrast('#F7DD7D', '#101D3D'):.2f}")

print("\n=== GRAPE (kelas 9) ===")
print(f"600 on white text      : {contrast('#FFFFFF', grape[600]):.2f}")
print(f"700 on white text      : {contrast('#FFFFFF', grape[700]):.2f}")
print(f"text-700 on white      : {contrast(grape[700], '#FFFFFF'):.2f}")
print(f"text-700 on 100 (chip) : {contrast(grape[700], grape[100]):.2f}")
print(f"text-300 on 950 (dark) : {contrast(grape[300], slate_navy[950]):.2f}")
print(f"text-400 on 900 (dark) : {contrast(grape[400], slate_navy[900]):.2f}")

print("\n=== NAVY dark mode ===")
print(f"slate-100 text on 950  : {contrast('#E9EDF6', slate_navy[950]):.2f}")
print(f"card 900 on page 950   : {contrast(slate_navy[900], slate_navy[950]):.2f}")
print(f"inset 800 on card 900  : {contrast(slate_navy[800], slate_navy[900]):.2f}")
print(f"brand 600 btn on 950   : {contrast(emerald[600], slate_navy[950]):.2f}")

print("\n=== Light mode base ===")
print(f"navy ink #1C2743 on page #FAF7EF : {contrast('#1C2743', '#FAF7EF'):.2f}")
print(f"muted #5D6B87 on page #FAF7EF    : {contrast('#5D6B87', '#FAF7EF'):.2f}")
print(f"white card on page #FAF7EF       : {contrast('#FFFFFF', '#FAF7EF'):.2f}")
print(f"footer navy #16294A w/ #FFE8BE   : {contrast('#FFE8BE', emerald[950]):.2f}")
print(f"gold-300 link on navy #16294A    : {contrast(amber[300], emerald[950]):.2f}")
