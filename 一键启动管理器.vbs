Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
Set folder = fso.GetFolder(fso.GetParentFolderName(WScript.ScriptFullName))
For Each item In folder.Files
  If LCase(fso.GetExtensionName(item.Name)) = "ps1" And LCase(Left(item.Name, 6)) <> "split-" Then
    command = "powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -File " & Chr(34) & item.Path & Chr(34)
    shell.Run command, 0, False
    Exit For
  End If
Next
