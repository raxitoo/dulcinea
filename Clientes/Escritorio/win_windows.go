package main

import (
	"fmt"
	"syscall"
	"unsafe"
)

func wtext(t string) *uint16 { p, _ := syscall.UTF16PtrFromString(t); return p }
func preferido(name string) error {
	f := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW")
	r, _, _ := f.Call(0, 0, uintptr(unsafe.Pointer(wtext(name))), 0, 0, 1)
	if r <= 32 {
		return fmt.Errorf("Windows no encontró una aplicación para HTML (%d)", r)
	}
	return nil
}
func aviso(msg string) {
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(wtext(msg))), uintptr(unsafe.Pointer(wtext("Dulcinea"))), 48)
}
