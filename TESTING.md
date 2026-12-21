# Cross-browser testing with Claude Code

This guide explains how to let Claude Code (or any MCP client) open a page and inspect it in these browsers:

| Browser                   | Where                   | How                                                                  |
| ------------------------- | ----------------------- | -------------------------------------------------------------------- |
| Safari                    | macOS                   | `safari-mcp` MCP server                                              |
| Safari Technology Preview | macOS                   | `safari-mcp-stp` MCP server                                          |
| Firefox                   | macOS                   | `firefox` MCP server                                                 |
| Chrome                    | macOS                   | `chrome-devtools` MCP server                                         |
| Edge                      | Windows 11 in Parallels | `pdfm-mcp` MCP server + Chrome DevTools Protocol (CDP) inside the VM |
| Firefox                   | Windows 11 in Parallels | `pdfm-mcp` MCP server + WebDriver BiDi inside the VM                 |

"Inspect" means running JavaScript in the page and reading back the result. The examples below use https://sanomalearning.design. Each browser should return the title `Sanoma Learning Design System`, the h1 `Learn, develop, deploy` and the custom elements `sl-announcer`, `sl-badge` and `sl-icon`.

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
      "args": ["@mozilla/firefox-mcp@latest"]
    },
    "chrome-devtools": {
      "type": "stdio",
      "command": "npx",
      "args": ["chrome-devtools-mcp@latest"]
    },
    "pdfm-mcp": {
      "type": "stdio",
      "command": "/opt/homebrew/bin/pdfm-mcp",
      "args": []
    }
  }
}
```

Prerequisites:

- **Safari and Safari Technology Preview**: you need a version whose `safaridriver` supports `--mcp`. Safari 27.x and the matching Safari Technology Preview both do. If Safari refuses automation, turn on remote automation: run `safaridriver --enable`, or tick _Develop → Allow Remote Automation_ in each app.
- **Firefox and Chrome**: install the browser and Node.js; `npx` fetches the MCP server.
- **Parallels**: you need Parallels Desktop with the `pdfm-mcp` binary installed (this guide uses `/opt/homebrew/bin/pdfm-mcp`). You also need a Windows 11 VM with **Parallels Tools installed**, because `parallels_vm_exec` doesn't work without them. Install Edge and Firefox in the VM. The VM in this guide is called `Windows 11`; get the name of yours with `parallels_list_vms`.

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
2. `evaluate_javascript` with `{ "expression": "return { title: document.title, … }" }`. The expression is a function **body**, so it needs an explicit `return`.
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
2. `evaluate_script` with `{ "function": "() => ({ title: document.title, … })" }`
3. Optionally:
   - `take_snapshot` returns the accessibility/DOM tree with UIDs; use `maxLines` to limit the output
   - `screenshot_page` takes a screenshot
   - `get_page_text` reads the page text

### Chrome: `chrome-devtools`

1. `new_page` with `{ "url": "https://sanomalearning.design" }`. The response lists every page and its `pageId`; every later call needs that ID.
2. `evaluate_script` with `{ "pageId": 2, "function": "() => ({ … })", "waitForStableDom": false }`
3. Optionally:
   - `take_snapshot` reads the accessibility tree
   - `list_console_messages` reads the console
   - `take_screenshot` takes a screenshot
   - `list_network_requests` lists the page's requests
   - `lighthouse_audit` runs a Lighthouse audit
   - `performance_start_trace` records a performance trace

## 4. Browsers in the Windows 11 VM

No browser MCP server runs inside the VM. The `pdfm-mcp` server can only:

- start the VM (`parallels_vm_start`)
- run commands in it (`parallels_vm_exec`)
- type and send keys (`parallels_vm_type`, `parallels_vm_send_key`)
- take screenshots (`parallels_vm_capture`, `parallels_vm_observe` for OCR)
- chain steps (`parallels_vm_sequence`)

So the workaround is:

1. Start the browser with a remote-debugging port.
2. Talk to that port from a PowerShell script that runs **inside the VM** through `parallels_vm_exec`.

The debugging ports listen on `127.0.0.1` inside the guest only. You can't reach them from the Mac, so the `chrome-devtools` and `firefox` MCP servers on the host can't use them.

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

### 4.6 Clean up

The browsers keep running with their debugging ports open, and the profiles stay on disk:

- Close Edge and Firefox in the VM yourself.
- Delete `C:\Temp\edge-mcp-test` and `C:\Temp\ff-mcp-test` once you're done.

## 5. Limitations

- **Edge and Firefox in the VM** only get what the scripts above give you: one-off JavaScript evaluation, plus screenshots and OCR through Parallels. There are no snapshot, console, network or click tools like the macOS servers have. Any CDP or BiDi command can be added to the scripts, though, for example:
  - CDP: `Runtime.enable` and `Log.enable` for console messages
  - BiDi: `session.subscribe` to `log.entryAdded`
- **A better setup** would be to make the guest's debugging ports reachable from the Mac (the VM's address is shown in `parallels_list_vms` under `Network.ipAddresses`). Then you could point a second `chrome-devtools` MCP server on the host at Edge with its `--browserUrl` option. This hasn't been tried yet.
- **Check browser versions in the VM.** In the setup this guide was written on, Firefox in the VM was version 135 while macOS had 162; update it before comparing browsers. Chrome is also installed in the VM and can be tested the same way as Edge.
