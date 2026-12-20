package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"
)

func TestGuardar(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "Mi usuario y Dulcinea ñ")
	for i := 0; i < 3; i++ {
		dest, e := guardar(dir)
		if e != nil {
			t.Fatal(e)
		}
		b, e := os.ReadFile(dest)
		if e != nil || !bytes.Equal(b, demo) || (!bytes.Contains(b, []byte("Ruleta Dulcinea")) && !bytes.Contains(b, []byte("https://dulciclientes.aglowwalnut32.chatgpt.site/"))) {
			t.Fatal("HTML distinto")
		}
		if i == 0 {
			if e = os.WriteFile(dest, []byte("antigua"), 0600); e != nil {
				t.Fatal(e)
			}
		}
	}
}
