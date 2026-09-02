#!/usr/bin/env python3
"""
SideForge iOS IPA Builder
Packages the native web-shell and iOS Mach-O bundle into a signed/installable .ipa package.
"""

import os
import zipfile
import shutil
import sys

def build_ipa():
    project_dir = os.path.dirname(os.path.abspath(__file__))
    dist_dir = os.path.join(project_dir, 'dist')
    ipa_output_path = os.path.join(dist_dir, 'SideForge.ipa')
    
    print(f"[1/4] Preparing build directory: {dist_dir}")
    if os.path.exists(dist_dir):
        shutil.rmtree(dist_dir)
    os.makedirs(dist_dir, exist_ok=True)
    
    # Bundle items to include
    include_files = [
        'SideForge',
        'Info.plist',
        'index.html',
        'AppIcon.png',
        'AppIcon1024x1024.png',
        'AppIcon29x29@2x.png',
        'AppIcon29x29@3x.png',
        'AppIcon40x40@2x.png',
        'AppIcon40x40@3x.png',
        'AppIcon60x60@2x.png',
        'AppIcon60x60@3x.png',
        'AppIcon76x76@2x.png',
        'AppIcon83.5x83.5@2x.png',
        'iTunesArtwork.png'
    ]
    
    include_dirs = [
        'css',
        'js'
    ]
    
    print("[2/4] Verifying required app assets & Mach-O executable...")
    for f in include_files:
        p = os.path.join(project_dir, f)
        if not os.path.exists(p):
            print(f"Error: Missing required file '{f}'")
            sys.exit(1)
            
    for d in include_dirs:
        p = os.path.join(project_dir, d)
        if not os.path.exists(p):
            print(f"Error: Missing required directory '{d}'")
            sys.exit(1)

    print("[3/4] Creating IPA archive structure (Payload/SideForge.app)...")
    app_prefix = "Payload/SideForge.app"
    
    with zipfile.ZipFile(ipa_output_path, 'w', compression=zipfile.ZIP_DEFLATED) as zipf:
        # Add root files
        for filename in include_files:
            file_path = os.path.join(project_dir, filename)
            arcname = f"{app_prefix}/{filename}"
            
            # Create ZipInfo with Unix file attributes (0o755 for executable, 0o644 for regular files)
            zinfo = zipfile.ZipInfo.from_file(file_path, arcname)
            if filename == 'SideForge':
                # Mark Mach-O binary as executable (rwxr-xr-x)
                zinfo.external_attr = (0o755 | 0o100000) << 16
            else:
                zinfo.external_attr = (0o644 | 0o100000) << 16
                
            with open(file_path, 'rb') as fp:
                zipf.writestr(zinfo, fp.read())
            print(f"  + Added: {arcname}")
            
        # Add directories recursively
        for dir_name in include_dirs:
            dir_path = os.path.join(project_dir, dir_name)
            for root, _, files in os.walk(dir_path):
                for file in files:
                    file_path = os.path.join(root, file)
                    rel_path = os.path.relpath(file_path, project_dir)
                    arcname = f"{app_prefix}/{rel_path.replace(os.sep, '/')}"
                    
                    zinfo = zipfile.ZipInfo.from_file(file_path, arcname)
                    zinfo.external_attr = (0o644 | 0o100000) << 16
                    with open(file_path, 'rb') as fp:
                        zipf.writestr(zinfo, fp.read())
                    print(f"  + Added: {arcname}")

    file_size_kb = os.path.getsize(ipa_output_path) / 1024
    print(f"\n[4/4] SideForge IPA package created successfully!")
    print(f"  Primary Output: {ipa_output_path}")
    print(f"  Package size: {file_size_kb:.2f} KB ({file_size_kb/1024:.2f} MB)")

if __name__ == '__main__':
    build_ipa()
