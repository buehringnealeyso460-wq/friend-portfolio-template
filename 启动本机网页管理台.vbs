Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
base = fso.GetParentFolderName(WScript.ScriptFullName)
nodePath = shell.ExpandEnvironmentStrings("%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe")
watchdogPath = base & "\admin-watchdog.js"
shell.Run Chr(34) & nodePath & Chr(34) & " " & Chr(34) & watchdogPath & Chr(34), 0, False
WScript.Sleep 1800
shell.Run "http://127.0.0.1:43128", 1, False
