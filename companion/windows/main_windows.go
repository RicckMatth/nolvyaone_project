package main

import (
	"bufio"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"

	"github.com/skip2/go-qrcode"
)

var (
	kernel = syscall.NewLazyDLL("kernel32.dll")
	shell  = syscall.NewLazyDLL("shell32.dll")
	user   = syscall.NewLazyDLL("user32.dll")
	crypt  = syscall.NewLazyDLL("crypt32.dll")
	adv    = syscall.NewLazyDLL("advapi32.dll")
)

type blob struct {
	Size uint32
	Data *byte
}

func dpapi(in []byte, decrypt bool) ([]byte, error) {
	if len(in) == 0 {
		return nil, errors.New("arquivo de configuração vazio")
	}
	before := blob{uint32(len(in)), &in[0]}
	var after blob
	proc := "CryptProtectData"
	if decrypt {
		proc = "CryptUnprotectData"
	}
	result, _, err := crypt.NewProc(proc).Call(uintptr(unsafe.Pointer(&before)), 0, 0, 0, 0, 1, uintptr(unsafe.Pointer(&after)))
	runtime.KeepAlive(in)
	if result == 0 {
		return nil, err
	}
	defer kernel.NewProc("LocalFree").Call(uintptr(unsafe.Pointer(after.Data)))
	return append([]byte(nil), unsafe.Slice(after.Data, int(after.Size))...), nil
}

func configPath() (string, error) {
	local := os.Getenv("LOCALAPPDATA")
	if !filepath.IsAbs(local) {
		return "", errors.New("LOCALAPPDATA não encontrado")
	}
	return filepath.Join(local, "Nolvya", "Deck Companion", "device.dat"), nil
}

func save(path string, cfg config) error {
	raw, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	out, err := dpapi(raw, false)
	if err != nil {
		return err
	}
	if err = os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	temp, err := os.CreateTemp(filepath.Dir(path), "device-*")
	if err != nil {
		return err
	}
	defer os.Remove(temp.Name())
	_, werr := temp.Write(out)
	cerr := temp.Close()
	if werr != nil {
		return werr
	}
	if cerr != nil {
		return cerr
	}
	return os.Rename(temp.Name(), path)
}

func readConfig(path string) (config, error) {
	var cfg config
	st, err := os.Stat(path)
	if err != nil {
		return cfg, err
	}
	if st.Size() > 8192 {
		return cfg, errors.New("configuração inválida")
	}
	in, err := os.ReadFile(path)
	if err != nil {
		return cfg, err
	}
	out, err := dpapi(in, true)
	if err != nil {
		return cfg, err
	}
	if err = json.Unmarshal(out, &cfg); err != nil {
		return cfg, err
	}
	if !hexToken.MatchString(cfg.Token) {
		return cfg, errors.New("credencial inválida")
	}
	return cfg, nil
}

func openShell(file, params string) error {
	verb := syscall.StringToUTF16Ptr("open")
	f, err := syscall.UTF16PtrFromString(file)
	if err != nil {
		return err
	}
	p, err := syscall.UTF16PtrFromString(params)
	if err != nil {
		return err
	}
	var arguments uintptr
	if params != "" {
		arguments = uintptr(unsafe.Pointer(p))
	}
	r, _, _ := shell.NewProc("ShellExecuteW").Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(f)), arguments, 0, 1)
	runtime.KeepAlive(p)
	if r <= 32 {
		return fmt.Errorf("Windows recusou a abertura (%d)", r)
	}
	return nil
}

type input struct {
	Type        uint32
	_           uint32
	VK, Scan    uint16
	Flags, Time uint32
	_           uint32
	Extra       uintptr
	_           [8]byte
}

func key(name string) error {
	codes := map[string][]uint16{"Ctrl+C": {0x11, 0x43}, "MediaPlayPause": {0xb3}, "VolumeMute": {0xad}, "VolumeDown": {0xae}, "VolumeUp": {0xaf}}
	seq := codes[name]
	if len(seq) == 0 {
		return errors.New("tecla indisponível")
	}
	if name == "Ctrl+C" {
		console, _, _ := kernel.NewProc("GetConsoleWindow").Call()
		front, _, _ := user.NewProc("GetForegroundWindow").Call()
		if front == 0 || front == console {
			return errors.New("nenhum aplicativo em foco")
		}
	}
	for _, vk := range []uintptr{0x10, 0x11, 0x12, 0x5b, 0x5c, uintptr(seq[len(seq)-1])} {
		state, _, _ := user.NewProc("GetAsyncKeyState").Call(vk)
		if state&0x8000 != 0 {
			return errors.New("teclas em uso no PC")
		}
	}
	var inputs []input
	for _, vk := range seq {
		inputs = append(inputs, input{Type: 1, VK: vk})
	}
	for i := len(seq) - 1; i >= 0; i-- {
		inputs = append(inputs, input{Type: 1, VK: seq[i], Flags: 2})
	}
	sent, _, _ := user.NewProc("SendInput").Call(uintptr(len(inputs)), uintptr(unsafe.Pointer(&inputs[0])), unsafe.Sizeof(inputs[0]))
	if sent != uintptr(len(inputs)) {
		return errors.New("o Windows bloqueou o atalho")
	}
	return nil
}

func launch(c command) error {
	switch c.Kind {
	case "web":
		return openShell(c.Target, "")
	case "key":
		return key(c.Target)
	case "app":
		switch c.Target {
		case "discord":
			p := filepath.Join(os.Getenv("LOCALAPPDATA"), "Discord", "Update.exe")
			if !filepath.IsAbs(p) {
				return errors.New("Discord não encontrado")
			}
			st, err := os.Stat(p)
			if err != nil || !st.Mode().IsRegular() {
				return errors.New("Discord não encontrado na instalação padrão")
			}
			return openShell(p, "--processStart Discord.exe")
		case "editor", "calculator":
			dir := make([]uint16, 32768)
			n, _, err := kernel.NewProc("GetSystemDirectoryW").Call(uintptr(unsafe.Pointer(&dir[0])), uintptr(len(dir)))
			if n == 0 || n >= uintptr(len(dir)) {
				return err
			}
			name := "notepad.exe"
			if c.Target == "calculator" {
				name = "calc.exe"
			}
			return openShell(filepath.Join(syscall.UTF16ToString(dir), name), "")
		}
	}
	return errors.New("ação não reconhecida")
}

func autorun(enable bool) error {
	path := syscall.StringToUTF16Ptr(`Software\Microsoft\Windows\CurrentVersion\Run`)
	label := syscall.StringToUTF16Ptr("NolvyaDeckCompanion")
	var handle uintptr
	result, _, _ := adv.NewProc("RegOpenKeyExW").Call(0x80000001, uintptr(unsafe.Pointer(path)), 0, 0x0002, uintptr(unsafe.Pointer(&handle)))
	if result != 0 {
		return syscall.Errno(result)
	}
	defer adv.NewProc("RegCloseKey").Call(handle)
	if enable {
		exe, err := os.Executable()
		if err != nil {
			return err
		}
		v, err := syscall.UTF16FromString(`"` + exe + `" --startup`)
		if err != nil {
			return err
		}
		result, _, _ = adv.NewProc("RegSetValueExW").Call(handle, uintptr(unsafe.Pointer(label)), 0, 1, uintptr(unsafe.Pointer(&v[0])), uintptr(len(v)*2))
	} else {
		result, _, _ = adv.NewProc("RegDeleteValueW").Call(handle, uintptr(unsafe.Pointer(label)))
		if result == 2 {
			return nil
		}
	}
	if result != 0 {
		return syscall.Errno(result)
	}
	return nil
}

func pcName() string {
	name, _ := os.Hostname()
	name = regexp.MustCompile("[^a-zA-Z0-9._ -]").ReplaceAllString(name, "-")
	name = strings.Trim(name, " ._-")
	if name == "" {
		name = "Meu PC"
	}
	if len(name) > 63 {
		name = name[:63]
	}
	return name
}

func newToken() (string, error) {
	var secret [32]byte
	if _, err := rand.Read(secret[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(secret[:]), nil
}

func verifyQR(a api, path string, cfg config) (config, int, error) {
	res, code, err := a.call(context.Background(), cfg.Token, map[string]string{"op": "probe"})
	if err != nil {
		return cfg, code, err
	}
	if !hexID.MatchString(res.Device) {
		return cfg, code, errors.New("pareamento não confirmado pelo servidor")
	}
	cfg.Paired = true
	cfg.QRPending = false
	if err := save(path, cfg); err != nil {
		return cfg, code, err
	}
	return cfg, code, nil
}

func qrPair(a api, path string, cfg config, reader *bufio.Scanner) (config, error) {
	var err error
	cfg.Token, err = newToken()
	if err != nil {
		return cfg, err
	}
	cfg.Paired = false
	cfg.QRPending = true
	cfg.Pending = ""
	if err = save(path, cfg); err != nil {
		return cfg, err
	}
	fingerprint := fmt.Sprintf("%x", sha256.Sum256([]byte(cfg.Token)))
	expiry := time.Now().Add(5 * time.Minute)
	params := url.Values{"deckCompanion": {fingerprint}, "pc": {pcName()}, "expires": {strconv.FormatInt(expiry.Unix(), 10)}}
	link := "https://nolvyaone.com.br/pulse.php#" + params.Encode()
	dir, err := os.MkdirTemp("", "NolvyaDeck-")
	if err != nil {
		return cfg, err
	}
	defer os.RemoveAll(dir)
	image := filepath.Join(dir, "QR-Nolvya.png")
	if err = qrcode.WriteFile(link, qrcode.Medium, 420, image); err != nil {
		return cfg, err
	}
	if err = openShell(image, ""); err != nil {
		fmt.Println("Não consegui exibir o QR. Digite M para parear com o código do painel.")
	}
	fmt.Printf("Escaneie o QR com o celular já conectado à sua conta Nolvya.\nReferência para comparar: %s\n", strings.ToUpper(fingerprint[:8]))
	for time.Now().Before(expiry) {
		fmt.Print("Depois de confirmar no celular, pressione Enter. [M] Código manual  [S] Sair: ")
		if !reader.Scan() {
			return cfg, errors.New("pareamento cancelado")
		}
		switch strings.ToLower(strings.TrimSpace(reader.Text())) {
		case "m":
			return pair(a, path, cfg, reader)
		case "s":
			return cfg, errors.New("pareamento cancelado")
		case "":
			if !time.Now().Before(expiry) {
				break
			}
			next, _, err := verifyQR(a, path, cfg)
			if err == nil {
				return next, nil
			}
			fmt.Println(err)
		}
	}
	return cfg, errors.New("QR vencido. Reabra o Companion para gerar outro")
}

func redeem(a api, path string, cfg config) (config, error) {
	name := pcName()
	result, code, err := a.call(context.Background(), cfg.Token, map[string]string{"op": "redeem", "code": cfg.Pending, "name": name})
	if err != nil {
		if code == 410 || code == 422 || code == 409 {
			cfg.Pending = ""
			if e := save(path, cfg); e != nil {
				return cfg, e
			}
		}
		return cfg, err
	}
	if !hexID.MatchString(result.Device) {
		return cfg, errors.New("pareamento não confirmado pelo servidor")
	}
	cfg.Paired = true
	cfg.Pending = ""
	return cfg, save(path, cfg)
}

func pair(a api, path string, cfg config, reader *bufio.Scanner) (config, error) {
	fmt.Println("No Nolvya One, abra Ferramentas > Stream Deck > Conexão com o PC > Gerar código.")
	fmt.Print("Cole o código aqui (ENTER vazio sai): ")
	if !reader.Scan() {
		return cfg, errors.New("pareamento cancelado")
	}
	cfg.Pending = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(reader.Text()), "-", ""))
	if cfg.Pending == "" {
		return cfg, errors.New("pareamento cancelado")
	}
	if !pairingCode.MatchString(cfg.Pending) {
		return cfg, errors.New("código inválido")
	}
	var err error
	cfg.Token, err = newToken()
	if err != nil {
		return cfg, err
	}
	cfg.QRPending = false
	cfg.Paired = false
	if err := save(path, cfg); err != nil {
		return cfg, err
	}
	return redeem(a, path, cfg)
}

func help() {
	fmt.Println("[P] Pausar/retomar  [W] Sites HTTPS  [T] Atalhos de teclado")
	fmt.Println("[A] Iniciar com o Windows  [D] Desativar início automático  [S] Sair")
	fmt.Println("Pressione Enter depois da opção. Para desvincular, remova este PC no painel do Nolvya.")
}

func run() error {
	name := syscall.StringToUTF16Ptr(`Local\NolvyaDeckCompanion-v1`)
	mutex, _, merr := kernel.NewProc("CreateMutexW").Call(0, 0, uintptr(unsafe.Pointer(name)))
	if mutex == 0 {
		return merr
	}
	defer kernel.NewProc("CloseHandle").Call(mutex)
	if merr == syscall.Errno(183) {
		return errors.New("o Companion já está aberto")
	}
	path, err := configPath()
	if err != nil {
		return err
	}
	startup := len(os.Args) == 2 && os.Args[1] == "--startup"
	if startup {
		w, _, _ := kernel.NewProc("GetConsoleWindow").Call()
		if w != 0 {
			user.NewProc("ShowWindow").Call(w, 6)
		}
	}
	fmt.Println("Nolvya Deck Companion · Windows | versão de teste 0.1")
	reader := bufio.NewScanner(os.Stdin)
	a := newAPI()
	cfg, err := readConfig(path)
	if err != nil && !os.IsNotExist(err) {
		return fmt.Errorf("não consegui ler o vínculo local: %w", err)
	}
	if cfg.Pending != "" {
		cfg, err = redeem(a, path, cfg)
		if err != nil {
			fmt.Println(err)
		}
	}
	if !cfg.Paired {
		if startup {
			return errors.New("abra o Companion manualmente para parear")
		}
		if cfg.QRPending {
			next, code, probeErr := verifyQR(a, path, cfg)
			if probeErr == nil {
				cfg = next
			} else if code != 404 {
				return probeErr
			}
		}
		if !cfg.Paired {
			fmt.Print("[Enter] Abrir o QR no PC  [M] Usar código manual: ")
			if !reader.Scan() {
				return errors.New("pareamento cancelado")
			}
			if strings.EqualFold(strings.TrimSpace(reader.Text()), "m") {
				cfg, err = pair(a, path, cfg, reader)
			} else {
				cfg, err = qrPair(a, path, cfg, reader)
			}
			if err != nil {
				return err
			}
		}
	}
	fmt.Println("Este PC está vinculado. Discord, Bloco de Notas e Calculadora estão habilitados.")
	fmt.Printf("Sites HTTPS: %t | Atalhos de teclado: %t\n", cfg.Web, cfg.Keys)
	help()
	controls := make(chan string)
	go func() {
		for reader.Scan() {
			controls <- strings.ToLower(strings.TrimSpace(reader.Text()))
		}
		close(controls)
	}()
	timer := time.NewTimer(0)
	defer timer.Stop()
	paused, online := false, false
	delay := 2 * time.Second
	ctx := context.Background()
	for {
		select {
		case cmd, ok := <-controls:
			if !ok || cmd == "s" {
				return nil
			}
			switch cmd {
			case "p":
				paused = !paused
				if paused {
					fmt.Println("Pausado neste PC.")
				} else {
					fmt.Println("Controle retomado.")
				}
			case "w", "t":
				old := cfg
				if cmd == "w" {
					cfg.Web = !cfg.Web
				} else {
					cfg.Keys = !cfg.Keys
				}
				if err := save(path, cfg); err != nil {
					fmt.Println("Não foi possível gravar:", err)
					cfg = old
				}
				fmt.Printf("Sites HTTPS: %t | Atalhos de teclado: %t\n", cfg.Web, cfg.Keys)
			case "a", "d":
				if err := autorun(cmd == "a"); err != nil {
					fmt.Println("Início com Windows:", err)
				} else {
					fmt.Printf("Início com Windows: %t\n", cmd == "a")
				}
			default:
				help()
			}
		case <-timer.C:
			if paused {
				timer.Reset(2 * time.Second)
				continue
			}
			start := time.Now()
			res, code, err := a.call(ctx, cfg.Token, map[string]string{"op": "poll"})
			if code == 401 {
				_ = autorun(false)
				if err := os.Remove(path); err != nil && !os.IsNotExist(err) {
					return err
				}
				return errors.New("PC desvinculado. Abra de novo para parear")
			}
			if err != nil {
				if online || delay == 2*time.Second {
					fmt.Println("Sem conexão com a Nolvya. Reconectando automaticamente.")
				}
				online = false
				delay = min(delay*2, 20*time.Second)
				timer.Reset(delay)
				continue
			}
			if !online {
				fmt.Println("Conectado. Aguardando botões do Deck.")
				online = true
			}
			if c := res.Command; c != nil && hexID.MatchString(c.ID) {
				result := dispatch(cfg, *c, time.Since(start), launch)
				_, _, _ = a.call(ctx, cfg.Token, map[string]string{"op": "ack", "id": c.ID, "result": result})
			}
			delay = 2 * time.Second
			timer.Reset(delay)
		}
	}
}

func main() {
	if err := run(); err != nil {
		fmt.Println("Nolvya:", err)
		if len(os.Args) == 1 {
			fmt.Println("Pressione Enter para fechar.")
			_, _ = bufio.NewReader(os.Stdin).ReadString('\n')
		}
	}
}
