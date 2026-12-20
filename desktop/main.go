package main

import (
	"archive/zip"
	"bufio"
	"bytes"
	"crypto/sha256"
	_ "embed"
	"errors"
	"fmt"
	"io"
	"log"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"

	webview "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
)

//go:embed build/payload.zip
var payload []byte

const title = "Sodiq Maxsum v43.3.0"

func main() {
	// Use the Windows system scale when creating the native host window.
	windows.NewLazySystemDLL("user32.dll").NewProc("SetProcessDPIAware").Call()
	if err := run(); err != nil {
		showError(err.Error())
	}
}

func run() error {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		return errors.New("Windows mahalliy ma’lumotlar papkasini topib bo‘lmadi.")
	}
	root := filepath.Join(base, "Sodiq Maxsum")
	if err := os.MkdirAll(root, 0700); err != nil {
		return err
	}

	lockID := sha256.Sum256([]byte(strings.ToLower(root)))
	lockName, _ := windows.UTF16PtrFromString(fmt.Sprintf("Local\\SodiqMaxsum-%x", lockID[:12]))
	lock, _, lockErr := windows.NewLazySystemDLL("kernel32.dll").NewProc("CreateMutexW").Call(0, 0, uintptr(unsafe.Pointer(lockName)))
	if lock == 0 {
		return lockErr
	}
	defer windows.CloseHandle(windows.Handle(lock))
	if errors.Is(lockErr, windows.ERROR_ALREADY_EXISTS) {
		return errors.New("Sodiq Maxsum oynasi allaqachon ochilgan.")
	}

	version, err := webviewloader.GetInstalledVersion()
	if err != nil || version == "" {
		return errors.New("Microsoft Edge WebView2 Runtime topilmadi. Uni o‘rnatib, dasturni qayta oching.\n\nhttps://developer.microsoft.com/microsoft-edge/webview2/")
	}
	app, err := unpack(root)
	if err != nil {
		return fmt.Errorf("Dastur fayllarini tayyorlab bo‘lmadi: %w", err)
	}

	logPath := filepath.Join(root, "desktop.log")
	logFile, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0600)
	if err != nil {
		return err
	}
	defer logFile.Close()
	log.SetOutput(logFile)
	server, address, err := startServer(app, filepath.Join(root, "data"), logFile)
	if err != nil {
		return fmt.Errorf("Mahalliy server ishga tushmadi: %w\n\n%s", err, logPath)
	}
	defer server.stop()

	window := webview.NewWithOptions(webview.WebViewOptions{
		DataPath:  filepath.Join(root, "webview"),
		AutoFocus: true,
		WindowOptions: webview.WindowOptions{
			Title: title, Width: 1160, Height: 750,
		},
	})
	if window == nil {
		return fmt.Errorf("Dastur oynasi ochilmadi. Jurnal fayli:\n%s", logPath)
	}
	defer window.Destroy()
	const showMaximized = 3
	windows.NewLazySystemDLL("user32.dll").NewProc("ShowWindow").Call(uintptr(window.Window()), showMaximized)
	window.Navigate(address)
	window.Run()
	return nil
}

func showError(message string) {
	user32 := windows.NewLazySystemDLL("user32.dll")
	caption, _ := windows.UTF16PtrFromString(title)
	content, _ := windows.UTF16PtrFromString(message)
	user32.NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(content)), uintptr(unsafe.Pointer(caption)), 0x10)
}

func unpack(root string) (string, error) {
	sum := sha256.Sum256(payload)
	target := filepath.Join(root, fmt.Sprintf("app-v43-%x", sum[:8]))
	if _, err := os.Stat(filepath.Join(target, "ready")); err == nil {
		return target, nil
	}
	stage, err := os.MkdirTemp(root, ".install-")
	if err != nil {
		return "", err
	}
	defer os.RemoveAll(stage)

	reader, err := zip.NewReader(bytes.NewReader(payload), int64(len(payload)))
	if err != nil {
		return "", err
	}
	for _, entry := range reader.File {
		name := filepath.FromSlash(entry.Name)
		if !filepath.IsLocal(name) || !entry.Mode().IsRegular() {
			return "", fmt.Errorf("Arxivdagi fayl yo‘li yaroqsiz: %s", entry.Name)
		}
		if err := unpackFile(entry, filepath.Join(stage, name)); err != nil {
			return "", err
		}
	}
	if err := os.WriteFile(filepath.Join(stage, "ready"), nil, 0600); err != nil {
		return "", err
	}
	return target, os.Rename(stage, target)
}

func unpackFile(entry *zip.File, path string) error {
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	input, err := entry.Open()
	if err != nil {
		return err
	}
	defer input.Close()
	output, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(output, input)
	return errors.Join(copyErr, output.Close())
}

type localServer struct {
	cmd   *exec.Cmd
	input io.WriteCloser
	done  chan error
}

func (s *localServer) stop() {
	s.input.Close()
	select {
	case <-s.done:
	case <-time.After(3 * time.Second):
		s.cmd.Process.Kill()
		<-s.done
	}
}

func startServer(app, data string, diagnostics io.Writer) (*localServer, string, error) {
	crm := filepath.Join(app, "crm")
	cmd := exec.Command(filepath.Join(app, "node.exe"), filepath.Join(crm, "local-server.mjs"))
	cmd.Dir = crm
	cmd.Env = append(os.Environ(), "SM_DESKTOP_DATA_DIR="+data, "NODE_OPTIONS=", "NODE_PATH=")
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	cmd.Stderr = diagnostics

	input, err := cmd.StdinPipe()
	if err != nil {
		return nil, "", err
	}
	output, err := cmd.StdoutPipe()
	if err != nil {
		input.Close()
		return nil, "", err
	}
	if err := cmd.Start(); err != nil {
		input.Close()
		output.Close()
		return nil, "", err
	}
	server := &localServer{cmd: cmd, input: input, done: make(chan error, 1)}
	ready := make(chan string, 1)
	go func() {
		scanner := bufio.NewScanner(output)
		for scanner.Scan() {
			line := scanner.Text()
			if address, ok := strings.CutPrefix(line, "SODIQ_READY "); ok {
				select {
				case ready <- address:
				default:
				}
			}
		}
		server.done <- errors.Join(scanner.Err(), cmd.Wait())
	}()

	select {
	case address := <-ready:
		if validAddress(address) {
			return server, address, nil
		}
		server.stop()
		return nil, "", errors.New("Mahalliy server manzili noto‘g‘ri.")
	case err := <-server.done:
		input.Close()
		if err == nil {
			err = errors.New("Server oynasi ochilishidan oldin yopildi.")
		}
		return nil, "", err
	case <-time.After(25 * time.Second):
		server.stop()
		return nil, "", errors.New("Server javob berish vaqti tugadi.")
	}
}

func validAddress(address string) bool {
	parsed, err := url.Parse(address)
	return err == nil && parsed.Scheme == "http" && parsed.Hostname() == "127.0.0.1" &&
		parsed.Port() != "" && parsed.User == nil && parsed.RawQuery == "" && parsed.Fragment == "" &&
		(parsed.Path == "/" || strings.HasPrefix(parsed.Path, "/_desktop/setup/"))
}
