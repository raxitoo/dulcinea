// Dulcinea. Aplicación portátil sin instalación del servidor de caja.
package main

import (
	"bytes"
	"crypto/sha256"
	_ "embed"
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
)

//go:embed Dulcinea.html
var demo []byte

func guardar(dir string) (string, error) {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return "", err
	}
	dest := filepath.Join(dir, "Dulcinea.html")
	if b, e := os.ReadFile(dest); e == nil && bytes.Equal(b, demo) {
		return dest, nil
	}
	tmp, e := os.CreateTemp(dir, "copia-*.tmp")
	if e != nil {
		return "", e
	}
	defer os.Remove(tmp.Name())
	_, e = tmp.Write(demo)
	if e2 := tmp.Close(); e == nil {
		e = e2
	}
	if e != nil {
		return "", e
	}
	if e = os.Rename(tmp.Name(), dest); e != nil {
		return "", e
	}
	b, e := os.ReadFile(dest)
	if e != nil {
		return "", e
	}
	if !bytes.Equal(b, demo) {
		return "", fmt.Errorf("no se pudo comprobar la copia")
	}
	return dest, nil
}
func abrir(dest string) error {
	path := filepath.ToSlash(dest)
	if runtime.GOOS == "windows" {
		path = "/" + path
	}
	u := (&url.URL{Scheme: "file", Path: path}).String()
	switch runtime.GOOS {
	case "windows":
		for _, exe := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			for _, k := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
				root := os.Getenv(k)
				if root == "" {
					continue
				}
				trial := filepath.Join(root, exe)
				if _, e := os.Stat(trial); e == nil {
					if e = exec.Command(trial, "--app="+u).Start(); e == nil {
						return nil
					}
				}
			}
		}
		return preferido(dest)
	case "darwin":
		return exec.Command("/usr/bin/open", dest).Run()
	default:
		for _, name := range []string{"microsoft-edge", "google-chrome", "chromium", "chromium-browser"} {
			if exe, e := exec.LookPath(name); e == nil {
				if e = exec.Command(exe, "--app="+u).Start(); e == nil {
					return nil
				}
			}
		}
		return exec.Command("xdg-open", dest).Run()
	}
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == "--verificar" {
		fmt.Printf("%x\n", sha256.Sum256(demo))
		return
	}
	root, e := os.UserConfigDir()
	if runtime.GOOS == "windows" && os.Getenv("LOCALAPPDATA") != "" {
		root = os.Getenv("LOCALAPPDATA")
		e = nil
	}
	if e == nil {
		var dest string
		dest, e = guardar(filepath.Join(root, "Dulciclientes", "Carta"))
		if e == nil {
			e = abrir(dest)
		}
	}
	if e != nil {
		aviso("No se pudo abrir la demo. Prueba con el archivo Dulciclientes/Dulcinea.html.\n\n" + e.Error())
		os.Exit(1)
	}
}
