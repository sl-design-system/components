# Cross-browser testing with Claude Code

This guide explains how to let Claude Code (or any MCP client) open a page and inspect it in these browsers:

| Browser                   | Where                   | How                                                                          |
| ------------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| Safari                    | macOS                   | `safari-mcp` MCP server                                                      |
| Safari Technology Preview | macOS                   | `safari-mcp-stp` MCP server                                                  |
| Firefox                   | macOS                   | `firefox` MCP server                                                         |
| Chrome                    | macOS                   | `chrome-devtools` MCP server                                                 |
| Edge                      | Windows 11 in Parallels | `edge-vm` MCP server (4.6), or a CDP script inside the VM (4.3)              |
| Firefox                   | Windows 11 in Parallels | `firefox-vm` MCP server over SSH (4.7), or a BiDi script inside the VM (4.4) |

The `pdfm-mcp` MCP server controls the VM itself: it starts it, runs commands in it, sends keys and takes screenshots.

"Inspect" means running JavaScript in the page and reading back the result. The examples below use https://sanomalearning.design. Each browser should return the title `Sanoma Learning Design System`, the h1 `Learn, develop, deploy` and the custom elements `sl-announcer`, `sl-badge` and `sl-icon`.

## Setup

Everything below has to be installed once. Items marked _optional_ are only needed for the part of the guide named after them.

**On the Mac**

| What                                  | How to get it                                                                                                         | Needed for                                                                                             |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Claude Code                           | [claude.com/claude-code](https://claude.com/claude-code)                                                              | everything                                                                                             |
| Safari 27 or later                    | built in; update macOS                                                                                                | `safari-mcp` (its `safaridriver` must support `--mcp`)                                                 |
| Safari Technology Preview             | [developer.apple.com/safari/resources](https://developer.apple.com/safari/resources/)                                 | `safari-mcp-stp`                                                                                       |
| Firefox                               | [mozilla.org/firefox](https://www.mozilla.org/firefox/)                                                               | `firefox`                                                                                              |
| Google Chrome                         | [google.com/chrome](https://www.google.com/chrome/)                                                                   | `chrome-devtools`                                                                                      |
| Node.js (with `npx`)                  | [nodejs.org](https://nodejs.org/) or a version manager such as nvm                                                    | `firefox`, `chrome-devtools`, `edge-vm`, `firefox-vm` (`npx` downloads these MCP servers on first use) |
| Parallels Desktop                     | [parallels.com](https://www.parallels.com/)                                                                           | the Windows VM                                                                                         |
| `pdfm-mcp`                            | `brew install --cask parallels/tap/pdfm-mcp` ([github.com/Parallels/pdfm-mcp](https://github.com/Parallels/pdfm-mcp)) | controlling the VM                                                                                     |
| VoiceOver, `osascript`, `ssh`, `curl` | built in                                                                                                              | —                                                                                                      |

Settings to turn on:

- **Remote automation in Safari and Safari Technology Preview:** run `safaridriver --enable`, or tick _Develop → Allow Remote Automation_ in each app.
- _Optional, 5.1:_ **AppleScript control of VoiceOver:** VoiceOver Utility → _General → Allow VoiceOver to be controlled with AppleScript_.
- _Optional, 5.1:_ **Silent VoiceOver:** VoiceOver Utility → _Speech → Voices → Mute speech_, and _Sound → Mute sound effects_.

**In the Windows 11 VM**

| What                       | How to get it                                                                            | Needed for                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Windows 11 VM              | Parallels Desktop                                                                        | section 4                                                         |
| Parallels Tools            | Parallels Desktop → _Actions → Install Parallels Tools_                                  | everything in the VM: `parallels_vm_exec` doesn't work without it |
| Microsoft Edge             | built in                                                                                 | 4.3, `edge-vm`                                                    |
| Firefox                    | [mozilla.org/firefox](https://www.mozilla.org/firefox/)                                  | 4.4, `firefox-vm`                                                 |
| _Optional:_ NVDA           | [nvaccess.org](https://www.nvaccess.org/download/), installed to `C:\Program Files\NVDA` | 5.2                                                               |
| _Optional:_ OpenSSH Server | `Add-WindowsCapability`, see 4.7                                                         | `firefox-vm`                                                      |

Keep the VM's browsers up to date yourself: they don't update along with the Mac's.

## 1. Set up the MCP servers

Add these servers to your user config (`~/.claude.json`, under `mcpServers`), or run `claude mcp add --scope user …` for each one:

```json
{
  "mcpServers": {
    "safari-mcp": {
      "type": "stdio",
      "command": "/usr/bin/safaridriver",
      "args": ["--mcp"]
    },
    "safari-mcp-stp": {
      "type": "stdio",
      "command": "/Applications/Safari Technology Preview.app/Contents/MacOS/safaridriver",
      "args": ["--mcp"]
    },
    "firefox": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@mozilla/firefox-mcp@latest"]
    },
    "chrome-devtools": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest"]
    },
    "pdfm-mcp": {
      "type": "stdio",
      "command": "/opt/homebrew/bin/pdfm-mcp",
      "args": []
    }
  }
}
```

Install everything in [Setup](#setup) first. The VM in this guide is called `Windows 11`; get the name of yours with `parallels_list_vms`.

Two details in this config:

- `-y` lets `npx` download a server the first time without asking for confirmation, which an MCP client can't answer.
- `/opt/homebrew/bin/pdfm-mcp` is Homebrew's default location on Apple silicon. If yours is elsewhere, use the path that `which pdfm-mcp` prints.

Restart Claude Code after changing the config. Run `/mcp` to check that every server is connected.

## 2. The check script

Run this expression in every browser. It works in both "function body" and "arrow function" form:

```js
({
  title: document.title,
  url: location.href,
  ua: navigator.userAgent,
  h1: document.querySelector('h1')?.textContent?.trim(),
  customEls: [
    ...new Set(
      [...document.querySelectorAll('*')].map(e => e.localName).filter(n => n.includes('-'))
    )
  ]
});
```

## 3. Browsers on macOS

The macOS browsers are easy: open a tab, then evaluate the script.

### Safari: `safari-mcp`

1. `create_tab` with `{ "url": "https://sanomalearning.design" }`
2. `evaluate_javascript` with the check script from section 2 as a function **body**, so with an explicit `return` in front:

   ```json
   {
     "expression": "return { title: document.title, url: location.href, ua: navigator.userAgent, h1: document.querySelector('h1')?.textContent?.trim(), customEls: [...new Set([...document.querySelectorAll('*')].map(e => e.localName).filter(n => n.includes('-')))] };"
   }
   ```

3. Optionally:
   - `get_page_content` reads the text with UIDs
   - `browser_console_messages` reads the console
   - `screenshot` with `savePath` saves a PNG to disk; it never returns the image inline
   - `list_network_requests` lists the page's requests

### Safari Technology Preview: `safari-mcp-stp`

Same tools as Safari, with the `mcp__safari-mcp-stp__` prefix. To confirm you are really driving STP and not Safari, run:

```bash
pgrep -lf "Safari Technology Preview.app/Contents/MacOS/safaridriver --mcp"
```

The user agent also gives it away, because STP reports its own version (for example `Version/27.0` while Safari reports `Version/27.3`).

### Firefox: `firefox`

1. `new_page` with `{ "url": "https://sanomalearning.design", "wait": "complete" }`
2. `evaluate_script` with the check script from section 2 as an arrow function:

   ```json
   {
     "function": "() => ({ title: document.title, url: location.href, ua: navigator.userAgent, h1: document.querySelector('h1')?.textContent?.trim(), customEls: [...new Set([...document.querySelectorAll('*')].map(e => e.localName).filter(n => n.includes('-')))] })"
   }
   ```

3. Optionally:
   - `take_snapshot` returns the accessibility/DOM tree with UIDs; use `maxLines` to limit the output
   - `screenshot_page` takes a screenshot
   - `get_page_text` reads the page text

### Chrome: `chrome-devtools`

1. `new_page` with `{ "url": "https://sanomalearning.design" }`. The response lists every page and its `pageId`; every later call needs that ID.
2. `evaluate_script` with the same arrow function. Replace `1` with the `pageId` that step 1 listed for the sanomalearning.design page:

   ```json
   {
     "pageId": 1,
     "function": "() => ({ title: document.title, url: location.href, ua: navigator.userAgent, h1: document.querySelector('h1')?.textContent?.trim(), customEls: [...new Set([...document.querySelectorAll('*')].map(e => e.localName).filter(n => n.includes('-')))] })",
     "waitForStableDom": false
   }
   ```

3. Optionally:
   - `take_snapshot` reads the accessibility tree
   - `list_console_messages` reads the console
   - `take_screenshot` takes a screenshot
   - `list_network_requests` lists the page's requests
   - `lighthouse_audit` runs a Lighthouse audit
   - `performance_start_trace` records a performance trace

## 4. Browsers in the Windows 11 VM

No browser MCP server runs inside the VM. There are two ways to inspect its browsers:

- **From inside the VM**, with PowerShell scripts that `pdfm-mcp` runs (4.3 and 4.4). This needs no network setup, but only evaluates JavaScript.
- **From the Mac**, with the full MCP servers: `edge-vm` through a port forward (4.6) and `firefox-vm` through an SSH tunnel (4.7). This needs a one-time setup.

The `pdfm-mcp` server can only:

- start the VM (`parallels_vm_start`)
- run commands in it (`parallels_vm_exec`, or `parallels_vm_exec_start` and `parallels_vm_exec_result` for long-running ones such as installers)
- type and send keys (`parallels_vm_type`, `parallels_vm_send_key`)
- take screenshots (`parallels_vm_capture`, `parallels_vm_observe` for OCR)
- chain steps (`parallels_vm_sequence`)

> **Network values in this guide:** `10.211.55.3` is the VM's address and `10.211.55.0/24` the Parallels Shared network in the setup this guide was written on. Shared networking usually uses `10.211.55.0/24`, but the VM's address differs per VM and the range can be changed in Parallels. Look yours up with `parallels_list_vms` (`Network.ipAddresses`) and replace both everywhere below, including the firewall rules, the SSH commands and the MCP server configs.

Both ways start the browser with a remote-debugging port. That port listens on `127.0.0.1` inside the guest only, which is why reaching it from the Mac needs a port forward ([4.6](#46-reach-the-debugging-ports-from-the-mac), enough for Edge) or an SSH tunnel ([4.7](#47-ssh-tunnel-needed-for-the-firefox-mcp-server), needed for Firefox, works for Edge too).

### 4.1 Start or resume the VM

```
parallels_list_vms                      → find the VM name and check "State"
parallels_vm_start { vm_id: "Windows 11" }   (this also resumes a paused VM)
```

### 4.2 Things that will bite you

- **The display may be asleep.** `parallels_vm_capture` then returns a black image. Send a harmless key first, for example `parallels_vm_send_key { key: "left_shift" }`, wait 2 seconds and capture again.
- **Don't use `cmd /c start "" "…" --flag`.** The quoting breaks: Windows treats the first flag as the program to run and shows a _"Windows cannot find '--remote-debugging-port=9222'"_ dialog. Then the exec call hangs until it times out (2 minutes). Use PowerShell `Start-Process -FilePath … -ArgumentList …` instead.
- **Commands are limited to 4096 characters.** No shell runs in the guest either, so pipes and `$variables` only work inside `powershell -Command "…"`. For anything longer than a one-liner, write the script on the Mac and pass it as `powershell -NoProfile -EncodedCommand <base64>`. Encode it as UTF-16LE:

  ```bash
  iconv -f UTF-8 -t UTF-16LE script.ps1 | base64 | tr -d '\n'
  ```

  Encoding doubles the size, so keep scripts compact.

- **Don't name a PowerShell function `R`.** `R` is a built-in alias for `Invoke-History`, and the alias wins over your function, which fails with _"Cannot locate the history for Id 1"_. The scripts below use `Sx`/`Rx`.
- **Use a separate profile** (`--user-data-dir` for Edge, `-profile` plus `--new-instance` for Firefox). Otherwise an already-running browser instance swallows the debugging flag.
- **`stderr` contains CLIXML progress records** ("Preparing modules for first use", "Reading web response"). They are noise; read `stdout`.

### 4.3 Edge (Chrome DevTools Protocol)

Start Edge with a debugging port and a throwaway profile:

```
parallels_vm_exec {
  vm_id: "Windows 11",
  command: "powershell -NoProfile -Command \"Start-Process -FilePath 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe' -ArgumentList '--remote-debugging-port=9222','--user-data-dir=C:\\Temp\\edge-mcp-test','--no-first-run','https://sanomalearning.design'\""
}
```

Wait about 8 seconds, then check that the page is listed:

```
parallels_vm_exec {
  vm_id: "Windows 11",
  command: "powershell -NoProfile -Command \"(Invoke-WebRequest -UseBasicParsing http://127.0.0.1:9222/json/list).Content\""
}
```

Look for an entry with `"type": "page"` and `"url": "https://sanomalearning.design/"`.

To evaluate JavaScript, save this script on the Mac as `cdp.ps1`, encode it (see 4.2) and run `powershell -NoProfile -EncodedCommand <base64>`:

```powershell
$t = (Invoke-WebRequest -UseBasicParsing http://127.0.0.1:9222/json/list).Content | ConvertFrom-Json | Where-Object { $_.type -eq 'page' -and $_.url -like '*sanomalearning*' } | Select-Object -First 1
$ws = New-Object System.Net.WebSockets.ClientWebSocket
$ct = [Threading.CancellationToken]::None
$ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl, $ct).Wait()
$expr = "JSON.stringify({title:document.title,url:location.href,ua:navigator.userAgent,h1:document.querySelector('h1')?.textContent?.trim(),customEls:[...new Set([...document.querySelectorAll('*')].map(e=>e.localName).filter(n=>n.includes('-')))]})"
$msg = @{ id = 1; method = 'Runtime.evaluate'; params = @{ expression = $expr; returnByValue = $true } } | ConvertTo-Json -Compress
$bytes = [Text.Encoding]::UTF8.GetBytes($msg)
$ws.SendAsync([ArraySegment[byte]]$bytes, 'Text', $true, $ct).Wait()
$buf = New-Object byte[] 65536; $sb = New-Object Text.StringBuilder
do { $r = $ws.ReceiveAsync([ArraySegment[byte]]$buf, $ct).Result; [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $r.Count)) } while (-not $r.EndOfMessage)
$sb.ToString()
```

The output is the CDP response: `{"id":1,"result":{"result":{"type":"string","value":"{\"title\":…}"}}}`.

### 4.4 Firefox (WebDriver BiDi)

Start Firefox with a debugging port and a throwaway profile:

```
parallels_vm_exec {
  vm_id: "Windows 11",
  command: "powershell -NoProfile -Command \"New-Item -ItemType Directory -Force C:\\Temp\\ff-mcp-test | Out-Null; Start-Process -FilePath 'C:\\Program Files\\Mozilla Firefox\\firefox.exe' -ArgumentList '--remote-debugging-port=9223','-profile','C:\\Temp\\ff-mcp-test','--new-instance','https://sanomalearning.design'\""
}
```

Wait about 12 seconds, then check that the port is listening:

```
parallels_vm_exec {
  vm_id: "Windows 11",
  command: "powershell -NoProfile -Command \"Get-NetTCPConnection -LocalPort 9223 -State Listen | Out-String\""
}
```

Firefox has no `/json/list` endpoint. Instead, you open a BiDi session on `ws://127.0.0.1:9223/session` and send these commands in order: `session.new`, `browsingContext.getTree` (to find the tab), `script.evaluate` and `session.end`.

Save this script as `bidi.ps1`, encode it and run it the same way. It is deliberately compact, because the readable version exceeds the 4096-character limit once encoded:

```powershell
$w=New-Object Net.WebSockets.ClientWebSocket;$c=[Threading.CancellationToken]::None
$w.ConnectAsync([Uri]'ws://127.0.0.1:9223/session',$c).Wait();$b=New-Object byte[] 262144
function Sx($o){$x=[Text.Encoding]::UTF8.GetBytes(($o|ConvertTo-Json -Compress -Depth 9));$w.SendAsync([ArraySegment[byte]]$x,'Text',$true,$c).Wait()}
function Rx($i){while(1){$s='';do{$r=$w.ReceiveAsync([ArraySegment[byte]]$b,$c).Result;$s+=[Text.Encoding]::UTF8.GetString($b,0,$r.Count)}while(!$r.EndOfMessage);if($s -match "`"id`":$i[,}]"){return $s}}}
Sx @{id=1;method='session.new';params=@{capabilities=@{}}};$null=Rx 1
Sx @{id=2;method='browsingContext.getTree';params=@{}};$t=Rx 2|ConvertFrom-Json
$x=($t.result.contexts|?{$_.url -like '*sanoma*'}|select -First 1).context
$e="JSON.stringify({title:document.title,url:location.href,ua:navigator.userAgent,h1:document.querySelector('h1')?.textContent?.trim(),ce:[...new Set([...document.querySelectorAll('*')].map(e=>e.localName).filter(n=>n.includes('-')))]})"
Sx @{id=3;method='script.evaluate';params=@{expression=$e;target=@{context=$x};awaitPromise=$false}};Rx 3
Sx @{id=4;method='session.end';params=@{}};$null=Rx 4
```

The output is the BiDi response: `{"type":"success","id":3,"result":{"type":"success","result":{"type":"string","value":"{\"title\":…}"}}}`.

### 4.5 Visual check

```
parallels_vm_sequence {
  vm_id: "Windows 11",
  steps: [
    { tool: "parallels_vm_send_key", args: { key: "left_shift" } },
    { wait: { seconds: 2 } },
    { tool: "parallels_vm_capture", args: { max_dimension: 1000 } }
  ]
}
```

To read text on the screen without looking at the image, use `parallels_vm_observe` with `mode: "find"` and a `query`.

### 4.6 Reach the debugging ports from the Mac

Edge and Firefox only listen on `127.0.0.1`. A Windows port proxy forwards the VM's network ports 9322 and 9323 to the browsers' local ports 9222 and 9223. A firewall rule then lets in only the Parallels shared network (`10.211.55.0/24`). Run this once, elevated; the settings survive reboots:

```
parallels_vm_exec {
  vm_id: "Windows 11",
  elevated: true,
  command: "powershell -NoProfile -Command \"Set-Service iphlpsvc -StartupType Automatic; Start-Service iphlpsvc; netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=9322 connectaddress=127.0.0.1 connectport=9222; netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=9323 connectaddress=127.0.0.1 connectport=9223; New-NetFirewallRule -DisplayName 'Browser remote debugging (Parallels)' -Direction Inbound -Protocol TCP -LocalPort 9322,9323 -RemoteAddress 10.211.55.0/24 -Profile Any -Action Allow\""
}
```

The port proxy needs the IP Helper service (`iphlpsvc`), which is why the command starts it. The VM's IP address is listed in `parallels_list_vms` under `Network.ipAddresses` (`10.211.55.3` here).

> **Security:** these ports give full control of the browser to anyone who can connect, with no password. The firewall rule only lets in the Parallels shared network, which is the Mac and other VMs on it. Remove the forwards when you no longer need them (see 4.8).

**Edge works.** Chrome-based browsers accept requests addressed to an IP address and rewrite the WebSocket URLs to match the host you connected to:

```bash
curl http://10.211.55.3:9322/json/list   # webSocketDebuggerUrl comes back as ws://10.211.55.3:9322/devtools/page/…
```

So any CDP client on the Mac can connect to the VM's Edge, for example `Runtime.evaluate` from Node's built-in `WebSocket`. To get the full DevTools tool set, add a second Chrome DevTools MCP server that attaches to it:

```json
"edge-vm": {
  "type": "stdio",
  "command": "npx",
  "args": ["-y", "chrome-devtools-mcp@latest", "--browserUrl", "http://10.211.55.3:9322"]
}
```

Or add it from the command line:

```bash
claude mcp add --scope user edge-vm -- npx -y chrome-devtools-mcp@latest --browserUrl http://10.211.55.3:9322
```

Start a new Claude Code session afterwards: a session that's already running doesn't load servers added later. The server provides the same 38 tools as `chrome-devtools`, prefixed `mcp__edge-vm__`. `list_pages`, `evaluate_script`, `take_snapshot`, `list_console_messages` and `take_screenshot` were tested against Edge in the VM. Edge must already be running in the VM with `--remote-debugging-port=9222` before you use the server (see 4.3).

**Firefox only partly works.** Its HTTP server rejects any request whose `Host` header isn't the name and port it listens on (`localhost:9223`). It answers with `400 Bad request`, even when it was started with `--remote-allow-hosts 10.211.55.3,localhost,127.0.0.1`. Going through the forward on port 9323 therefore only works if the client sends `Host: localhost:9223`:

```bash
# 400 Bad Request
curl -i -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" http://10.211.55.3:9323/session
# 101 Switching Protocols
curl -i -H "Host: localhost:9223" -H "Connection: Upgrade" -H "Upgrade: websocket" -H "Sec-WebSocket-Version: 13" -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" http://10.211.55.3:9323/session
```

Browsers and Node's built-in `WebSocket` don't let you set `Host`, but the `ws` npm package does (`new WebSocket(url, { headers: { Host: 'localhost:9223' } })`). The Firefox MCP server can't use the forward at all: in `--connect-existing` mode it only connects to Marionette on localhost, and it has no host option. To make Firefox in the VM look like a local Firefox, use the SSH tunnel in 4.7 instead.

### 4.7 SSH tunnel (needed for the Firefox MCP server)

An SSH tunnel makes the VM's debugging ports appear on the Mac's `127.0.0.1`, on the same port numbers. Firefox then sees requests for `localhost`, and the Firefox MCP server's `--connect-existing` mode works. This works for Edge too (`127.0.0.1:9222`).

**1. Install OpenSSH Server in the VM** (elevated). This downloads it from Windows Update and takes about 1.5 minutes, so run it with `parallels_vm_exec_start` and poll the job with `parallels_vm_exec_result`:

```powershell
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0
Set-Service sshd -StartupType Automatic
Start-Service sshd
# The installer's firewall rule allows port 22 from anywhere; limit it to the Parallels network:
Set-NetFirewallRule -Name 'OpenSSH-Server-In-TCP' -RemoteAddress 10.211.55.0/24
```

**2. Create a key on the Mac** and authorize it in the VM. For an account in the Administrators group, Windows OpenSSH reads `C:\ProgramData\ssh\administrators_authorized_keys`, not the user's own `~\.ssh\authorized_keys`. That file must be writable only by Administrators and SYSTEM, otherwise sshd ignores it.

```bash
ssh-keygen -t ed25519 -N "" -C "parallels_vm" -f ~/.ssh/parallels_vm
cat ~/.ssh/parallels_vm.pub
```

```powershell
# elevated, in the VM; paste the public key
$f = 'C:\ProgramData\ssh\administrators_authorized_keys'
Add-Content -Path $f -Value 'ssh-ed25519 AAAA… parallels_vm' -Encoding ascii
icacls $f /reset            # drop permissions set on the file earlier; /inheritance:r alone keeps them
icacls $f /inheritance:r /grant '*S-1-5-32-544:F' /grant 'SYSTEM:F'
```

> **Security:** the key has no passphrase, so the tunnel can start without you, and it opens an administrator shell in the VM. Anything that can read `~/.ssh/parallels_vm` on the Mac gets full control of the VM. sshd only accepts connections from the Parallels network.

Check the login. Replace `<windows-user>` everywhere below with your local Windows account name (`whoami` in the VM, without the computer name):

```bash
ssh -i ~/.ssh/parallels_vm -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new <windows-user>@10.211.55.3 whoami
```

**3. Start Firefox in the VM with Marionette as well as BiDi.** The Firefox MCP server uses both: WebDriver Classic on port 2828 and BiDi on 9223. Add `--marionette` to the start command from 4.4:

```
Start-Process -FilePath 'C:\Program Files\Mozilla Firefox\firefox.exe' -ArgumentList '--marionette','--remote-debugging-port=9223','-profile','C:\Temp\ff-mcp-test','--new-instance','https://sanomalearning.design'
```

**4. Open the tunnel on the Mac.** The local ports must match the VM's ports, because both browsers hand out WebSocket URLs that contain their own port. Check first that nothing on the Mac already listens on 9222, 9223 or 2828 (`lsof -nP -iTCP:9222 -iTCP:9223 -iTCP:2828 -sTCP:LISTEN` should print nothing):

```bash
ssh -i ~/.ssh/parallels_vm -o IdentitiesOnly=yes -o BatchMode=yes -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -f -N \
  -L 127.0.0.1:9222:127.0.0.1:9222 -L 127.0.0.1:9223:127.0.0.1:9223 -L 127.0.0.1:2828:127.0.0.1:2828 \
  <windows-user>@10.211.55.3
```

`-f -N` runs the tunnel in the background until you stop it (`pkill -f "parallels_vm.* -N"`), or until the VM or the network goes away. The forwarded ports only accept connections from the Mac itself.

**Start it automatically at login (optional).** A LaunchAgent runs the same command without `-f`, starts it at login, and restarts it whenever it exits. If the VM isn't running, ssh fails and launchd tries again every 30 seconds (`ThrottleInterval`), until the VM is up. Save this as `~/Library/LaunchAgents/local.parallels-vm-tunnel.plist`, replacing `/Users/you` with your home folder and `WINDOWS_USER` with your Windows account (`<windows-user>` would break the XML):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>Label</key>
	<string>local.parallels-vm-tunnel</string>
	<key>ProgramArguments</key>
	<array>
		<string>/usr/bin/ssh</string>
		<string>-i</string>
		<string>/Users/you/.ssh/parallels_vm</string>
		<string>-o</string><string>IdentitiesOnly=yes</string>
		<string>-o</string><string>BatchMode=yes</string>
		<string>-o</string><string>ExitOnForwardFailure=yes</string>
		<string>-o</string><string>ConnectTimeout=10</string>
		<string>-o</string><string>ServerAliveInterval=30</string>
		<string>-o</string><string>ServerAliveCountMax=3</string>
		<string>-N</string>
		<string>-L</string><string>127.0.0.1:9222:127.0.0.1:9222</string>
		<string>-L</string><string>127.0.0.1:9223:127.0.0.1:9223</string>
		<string>-L</string><string>127.0.0.1:2828:127.0.0.1:2828</string>
		<string>WINDOWS_USER@10.211.55.3</string>
	</array>
	<key>RunAtLoad</key>
	<true/>
	<key>KeepAlive</key>
	<true/>
	<key>ThrottleInterval</key>
	<integer>30</integer>
	<key>StandardErrorPath</key>
	<string>/Users/you/Library/Logs/parallels-vm-tunnel.log</string>
</dict>
</plist>
```

Stop any tunnel you started by hand first, because it holds the same ports. Then load and check the agent:

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.parallels-vm-tunnel.plist
launchctl print gui/$(id -u)/local.parallels-vm-tunnel | grep -E "state|pid ="
```

The VM's host key must already be in `~/.ssh/known_hosts` (step 2 adds it), because `BatchMode=yes` can't ask about it. ssh errors go to `~/Library/Logs/parallels-vm-tunnel.log`. While the VM is off, a failed attempt is logged every 30 seconds and nothing clears the log, so empty it now and then (`: > ~/Library/Logs/parallels-vm-tunnel.log`) or unload the agent when you don't need the VM for a while.

**5. Use the Firefox MCP server** against the VM's Firefox:

```json
"firefox-vm": {
  "type": "stdio",
  "command": "npx",
  "args": ["-y", "@mozilla/firefox-mcp@latest", "--connect-existing", "--marionette-port", "2828", "--tool-preset", "developer"]
}
```

Tested through the tunnel: `get_firefox_info` reports Firefox 162.0.1, and `list_pages`, `evaluate_script`, `take_snapshot` and `screenshot_page` work on the VM's page. The `developer` preset gives 51 tools, including console, network and debugger tools; without it you get 37.

Firefox accepts one client at a time. While the MCP server is connected, the PowerShell BiDi script from 4.4 can't open its own session.

### 4.8 Clean up

The browsers keep running with their debugging ports open, and the profiles stay on disk:

- Close Edge and Firefox in the VM yourself.
- Delete `C:\Temp\edge-mcp-test` and `C:\Temp\ff-mcp-test` once you're done.
- Remove the port forwards and the firewall rule from 4.6 (elevated):

  ```
  netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=9322
  netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=9323
  Remove-NetFirewallRule -DisplayName 'Browser remote debugging (Parallels)'
  ```

- Stop the SSH tunnel from 4.7 on the Mac with `pkill -f "parallels_vm.* -N"`. If it runs as a LaunchAgent, `pkill` only makes launchd restart it; remove the agent instead with `launchctl bootout gui/$(id -u)/local.parallels-vm-tunnel` and delete its plist. OpenSSH Server stays installed and starts with Windows. To remove it, run `Remove-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0` (elevated) and delete the key from `administrators_authorized_keys`.
- On the Mac, remove the MCP servers (`claude mcp remove edge-vm -s user`, `claude mcp remove firefox-vm -s user`), delete the key (`rm ~/.ssh/parallels_vm ~/.ssh/parallels_vm.pub`) and the VM's host key (`ssh-keygen -R 10.211.55.3`).

## 5. Screen readers

The goal is to check what VoiceOver (macOS) and NVDA (Windows VM) announce on the page, **without the screen readers making any sound**. Both setups capture the speech as text instead.

The same steps are used for every browser:

1. Bring the browser window with the page to the front.
2. Move to the next heading, twice.
3. Move to the next link.
4. Move to the next landmark.
5. With NVDA: press Tab, and read the window title (NVDA+T).

On https://sanomalearning.design both screen readers report the same in every browser:

| Step               | Announced                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Next heading       | VoiceOver: "heading level 1 link Learn, develop, deploy"; NVDA: "main landmark, Learn, develop, deploy, link, heading, level 1" |
| Next heading again | VoiceOver: "Last heading"; NVDA: "no next heading"                                                                              |
| Next link          | "Start designing, link"                                                                                                         |
| Next landmark      | VoiceOver: "Landmark not found"; NVDA: "no next landmark"                                                                       |
| Tab (NVDA)         | "Start developing, link"                                                                                                        |

There is only one heading because "Explore", which looks like a second one, is a `<p class="ds-heading-1">`. The sidebar has `role="menu"`, so when the page gets focus NVDA can land inside that menu and switch to focus mode; 5.2 explains how to get out of it.

### 5.1 VoiceOver on macOS

**One-time setup, by the user:**

- Open VoiceOver Utility (`/System/Library/CoreServices/Applications/VoiceOver Utility.app`).
- Tick _General → Allow VoiceOver to be controlled with AppleScript_ and confirm with your password. You can check that it's on: the file `/private/var/db/Accessibility/.VoiceOverAppleScriptEnabled` should exist.

**Keeping it silent:** turn off VoiceOver's speech in VoiceOver Utility. VoiceOver stays on, and other apps and the Parallels VM keep their sound ([Apple's instructions](https://support.apple.com/en-ke/guide/voiceover/vo2682/mac)):

1. Open VoiceOver Utility (or press VO-Fn-F8 while VoiceOver is on; VO is Control-Option by default).
2. Speech: _Speech → Voices_, select _Mute speech_.
3. Sound effects: _Sound_, select _Mute sound effects_.

Deselect both after the test if you use VoiceOver yourself. Pressing Control only pauses the speech: VoiceOver starts speaking again as soon as its cursor moves, so that doesn't work for a test.

**Alternative: mute the whole Mac.** This also silences all other apps and the Parallels VM. Save the current settings first and restore them afterwards:

```bash
# Save the current volume and mute state
vol=$(osascript -e 'output volume of (get volume settings)')
muted=$(osascript -e 'output muted of (get volume settings)')
osascript -e 'set volume with output muted'
# … run the test …
osascript -e "set volume output volume $vol"
[ "$muted" = "false" ] && osascript -e 'set volume without output muted'
```

If `vol` and `muted` come back as `missing value`, the current output device (some external, HDMI or AirPlay devices) has no software volume. Muting then does nothing and VoiceOver stays audible, so use _Mute speech_ instead, or switch to the built-in speakers or headphones first.

**Starting and reading VoiceOver:**

- `osascript -e 'tell application "VoiceOver" to return content of last phrase'` starts VoiceOver if it isn't running, and returns the last thing it said ("Welcome to macOS. VoiceOver is on.").
- `tell application "VoiceOver" to quit` stops it.

**Driving it without Accessibility permission:** sending VoiceOver keys (Control-Option-…) through System Events needs _Privacy & Security → Accessibility_ permission for the app that runs `osascript`. Without it you get _"osascript is not allowed assistive access"_. You can avoid both keys and System Events:

- **Run VoiceOver commands by name:** `tell application "VoiceOver" to tell commander to perform command "find next heading"`.
  - The names must be **lowercase**. `"Find Next Heading"` fails with _"Command does not exist"_.
  - Names that work: `find next heading`, `find next link`, `find next landmark`, `move voiceover cursor to keyboard focus`, `start interacting with item`, `go to beginning`.
  - The full list is in the `*.title` keys of `/System/Library/PrivateFrameworks/ScreenReader.framework/Versions/A/Resources/*.loctable`, written in lowercase.
- **Bring a browser to the front by process ID** with AppKit's `NSRunningApplication`; this doesn't need System Events. Find the IDs first:
  - Safari and Safari Technology Preview: `pgrep -x Safari`, `pgrep -x "Safari Technology Preview"`
  - The Chrome that `chrome-devtools` started: `pgrep -f 'Google Chrome.app/Contents/MacOS/Google Chrome .*chrome-devtools-mcp'`. Shorter patterns also match Chrome's helper processes.
  - The Firefox that the `firefox` MCP started: `pgrep -f 'Firefox.app/Contents/MacOS/firefox .*-marionette'`. Without `-marionette` the pattern also matches your own Firefox.

**Reload the page before every run**, using each browser's MCP server. `find next link` moves the keyboard focus, so without a reload the next run starts somewhere else. Then run `osascript vo-test.applescript <pid>`:

```applescript
use framework "AppKit"
use scripting additions

on lastPhrase()
	delay 1.5
	tell application "VoiceOver" to return content of last phrase
end lastPhrase

on vo(cmd)
	tell application "VoiceOver" to tell commander to perform command cmd
	return cmd & " -> " & my lastPhrase()
end vo

on run argv
	set thePid to (item 1 of argv) as integer
	set out to {}
	set app_ to current application's NSRunningApplication's runningApplicationWithProcessIdentifier:thePid
	app_'s activateWithOptions:3
	delay 2.5
	set end of out to "activate window -> " & my lastPhrase()
	set end of out to my vo("move voiceover cursor to keyboard focus")
	set end of out to my vo("start interacting with item")
	set end of out to my vo("find next heading")
	set end of out to my vo("find next heading")
	set end of out to my vo("find next link")
	set end of out to my vo("find next landmark")
	set AppleScript's text item delimiters to linefeed
	return out as text
end run
```

Don't add `go to beginning` after activating the window. In Safari Technology Preview it jumped to the toolbar, and VoiceOver then only searched inside the toolbar ("Heading not found").

### 5.2 NVDA in the Windows 11 VM

**Keeping it silent, without touching the user's NVDA settings:** run a separate NVDA instance with a copy of the configuration. In the copy:

- the synthesizer is set to **"No speech"** (`silence`), so there's no sound
- the welcome dialog is turned off

NVDA logs at level 12 ("input/output"). At that level every phrase it would speak is written to the log as `Speaking [...]`, and every key it receives as `Input: kb(desktop):…`. The Speech Viewer window, if enabled in the configuration, shows the same text on screen. NVDA must not already be running.

```powershell
$dst = 'C:\Temp\nvda-test-config'
Copy-Item (Join-Path $env:APPDATA 'nvda') $dst -Recurse
$ini = Join-Path $dst 'nvda.ini'
(Get-Content $ini) -replace '^(\s*)synth\s*=.*$', '$1synth = silence' -replace 'showWelcomeDialogAtStartup = True', 'showWelcomeDialogAtStartup = False' | Set-Content $ini
Start-Process 'C:\Program Files\NVDA\nvda.exe' -ArgumentList '--config-path=C:\Temp\nvda-test-config','--log-level=12','--log-file=C:\Temp\nvda-test.log'
```

The log then shows `Loaded synthDriver silence`. NVDA reads "English (not supported)" on some elements, because the silence synthesizer reports no supported languages; ignore that.

**Driving it:**

1. **Bring the browser to the front** through `parallels_vm_exec`, using the browser's main-window process. Don't name the variable `$pid`: that's PowerShell's own process ID, so `AppActivate($pid)` brings the console to the front instead.

   ```powershell
   # msedge for Edge, firefox for Firefox
   $p = Get-Process msedge | Where-Object { $_.MainWindowTitle -like 'Sanoma*' } | Select-Object -First 1
   (New-Object -ComObject WScript.Shell).AppActivate($p.Id)
   ```

   - Every `parallels_vm_exec` briefly opens a console window that takes focus (NVDA announces `prl_tools_service.exe terminal`). So activate the browser in the **same** `parallels_vm_sequence`, right before the keys.

2. **Move focus into the page.**
   - Firefox: Ctrl+L, then F6. Activating the window alone leaves focus on the window, not the page, and NVDA's navigation keys do nothing.
   - Edge: F6 only. Don't press Ctrl+L there: Edge's address bar offers the clipboard as a "Text you copied" suggestion, NVDA reads it, and it ends up in the log. The VM shares its clipboard with the Mac.
3. **Firefox only:** press NVDA+F5 (Insert+F5) to refresh NVDA's copy of the page. Without it, NVDA kept treating `h`, `k` and `d` as typing (the log showed `typed word: hhkd`) instead of navigating.
4. **Send the test keys** with `parallels_vm_send_key`, 2 seconds apart:
   - NVDA+T is `{"events": [{"key": "insert", "event": "press"}, {"key": "t"}, {"key": "insert", "event": "release"}]}`
   - then `h`, `h`, `k`, `d` and `tab`
5. **Read the log** with `Get-Content C:\Temp\nvda-test.log` and keep the `Speaking` and `Input:` lines after your first key. To find that point, count the log's lines right before the run (`(Get-Content C:\Temp\nvda-test.log).Count`) and read only the lines after it. That works in both browsers; searching for the first key you sent, such as `Input: kb(desktop):control+l`, only works in Firefox, because Edge's run doesn't press Ctrl+L.

NVDA signals switching between browse mode and focus mode with a beep, not speech, so a mode change doesn't show up in the log.

**Clean up:**

- Quit NVDA with `nvda.exe -q`.
- Delete `C:\Temp\nvda-test.log`, because it can contain whatever was on screen or in the clipboard.
- Delete `C:\Temp\nvda-test-config` when you no longer need it.

## 6. Limitations

- **The PowerShell scripts** (4.3 and 4.4) only give one-off JavaScript evaluation, plus screenshots and OCR through Parallels. For snapshot, console, network and click tools, use `edge-vm` and `firefox-vm` from the Mac. Any CDP or BiDi command can be added to the scripts, though, for example:
  - CDP: `Runtime.enable` and `Log.enable` for console messages
  - BiDi: `session.subscribe` to `log.entryAdded`
- **Remote access from the Mac:** the port forward (4.6) works for Edge, including the full `edge-vm` MCP server. For Firefox, use the SSH tunnel (4.7); the Firefox MCP server works through it. Either way, the browser must already be running in the VM with its debugging port: the MCP servers attach to it, they don't start it.
- **Check browser versions in the VM** before comparing browsers; the VM's browsers don't update along with the Mac's. Chrome is also installed in the VM and can be tested the same way as Edge.
- **NVDA needs NVDA+F5 in Firefox** (5.2, step 3), also in Firefox 162. The cause is unknown; Edge doesn't need it.
