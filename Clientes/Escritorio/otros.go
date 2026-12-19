//go:build !windows

package main

import (
	"fmt"
	"os"
)

func aviso(msg string)            { fmt.Fprintln(os.Stderr, msg) }
func preferido(name string) error { return fmt.Errorf("Abre %s", name) }
