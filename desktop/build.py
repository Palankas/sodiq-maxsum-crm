"""Build the Windows x64 executable from the supplied desktop CRM source."""

from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile

from windows_icon import embed_windows_icon

ROOT = Path(__file__).resolve().parent
BUILD = ROOT / "build"
CRM = BUILD / "crm"
NODE_VERSION = "24.24.0"
NODE_SHA256 = "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e"
NODE_URL = f"https://nodejs.org/download/release/v{NODE_VERSION}/win-x64/node.exe"


def checked_run(*args, cwd=ROOT, env=None, capture=False):
    return subprocess.run(args, cwd=cwd, env=env, check=True,
                          capture_output=capture, text=True).stdout


def verify_runtime(path):
    with path.open("rb") as source:
        actual = sha256()
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            actual.update(chunk)
    if actual.hexdigest() != NODE_SHA256:
        raise SystemExit(f"Node.js SHA-256 verification failed for {path}")


def prepare_runtime():
    runtime = BUILD / "node.exe"
    if runtime.exists():
        verify_runtime(runtime)
        return runtime

    partial = BUILD / "node.exe.part"
    try:
        print(f"Downloading Node.js {NODE_VERSION} for Windows x64...", flush=True)
        with urlopen(NODE_URL, timeout=90) as response, partial.open("wb") as target:
            shutil.copyfileobj(response, target)
        verify_runtime(partial)
        partial.replace(runtime)
    finally:
        partial.unlink(missing_ok=True)
    return runtime


def module_directory(go, module):
    result = json.loads(checked_run(go, "mod", "download", "-json", module, capture=True))
    return Path(result["Dir"])


def make_payload(go, runtime):
    goroot = Path(checked_run(go, "env", "GOROOT", capture=True).strip())
    webview = module_directory(go, "github.com/jchv/go-webview2")
    winloader = module_directory(go, "github.com/jchv/go-winloader")
    xsys = module_directory(go, "golang.org/x/sys")
    licenses = {
        "Node.js.txt": ROOT / "licenses/Node.js.txt",
        "Go.txt": goroot / "LICENSE",
        "go-webview2.txt": webview / "LICENSE",
        "Microsoft-WebView2-SDK.txt": webview / "webviewloader/sdk/LICENSE.txt",
        "go-winloader.txt": winloader / "LICENSE.md",
        "golang-x-sys.txt": xsys / "LICENSE",
    }
    files = [CRM / "package.json", CRM / "local-server.mjs", CRM / "dist/server/index.js"]
    files.extend(sorted((CRM / "drizzle").glob("*.sql")))
    temporary = BUILD / "payload.zip.part"
    try:
        with ZipFile(temporary, "w", ZIP_DEFLATED) as archive:
            archive.write(runtime, "node.exe")
            for name, source in licenses.items():
                archive.write(source, f"licenses/{name}")
            for source in files:
                archive.write(source, f"crm/{source.relative_to(CRM).as_posix()}")
        temporary.replace(BUILD / "payload.zip")
    finally:
        temporary.unlink(missing_ok=True)


def main():
    go = shutil.which("go")
    if not go:
        raise SystemExit("Go 1.25.5 or newer must be on PATH.")
    host_node = shutil.which("node")
    if not host_node and os.name != "nt":
        raise SystemExit("Install Node.js 24 on the build machine to bundle the CRM.")

    runtime = prepare_runtime()
    checked_run(str(runtime) if os.name == "nt" else host_node,
                "scripts/build.mjs", cwd=CRM)
    make_payload(go, runtime)

    output = ROOT / "Sodiq-Maxsum-v43.3.0-Windows-x64.exe"
    env = {**os.environ, "GOOS": "windows", "GOARCH": "amd64", "CGO_ENABLED": "0"}
    checked_run(go, "build", "-buildvcs=false", "-trimpath",
                "-ldflags", "-s -w -H=windowsgui", "-o", str(output), ".", env=env)
    embed_windows_icon(output, CRM / "web" / "favicon.ico")
    print(output)


if __name__ == "__main__":
    main()
