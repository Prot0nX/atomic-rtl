Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
rootDir = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
scriptPath = fso.BuildPath(rootDir, "tools\gui-installer.js")
sh.CurrentDirectory = rootDir
sh.Run "node """ & scriptPath & """", 0, False
