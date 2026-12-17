"""Prepare Flutter's local server from the same sources as the desktop build."""
from pathlib import Path
import os
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parent
source = root / "desktop" / "build" / "crm"
runtime = root / "flutter" / "runtime"
target = runtime / "crm"
subprocess.run(["node", "scripts/build.mjs"], cwd=source, check=True)
target.mkdir(parents=True, exist_ok=True)
for name in ("dist", "drizzle"):
    shutil.copytree(source / name, target / name, dirs_exist_ok=True)
for name in ("package.json", "local-server.mjs"):
    shutil.copy2(source / name, target / name)
if os.name == "nt":
    sys.path.insert(0, str(root / "desktop"))
    from build import prepare_runtime
    shutil.copy2(prepare_runtime(), runtime / "node.exe")
    shutil.copy2(root / "desktop" / "licenses" / "Node.js.txt", runtime)
