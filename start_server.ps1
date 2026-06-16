Set-Location 'c:\Users\wys\Desktop\招标'
$env:Path = 'c:\Users\wys\.trae-cn\binaries\node\versions\24.16.0;' + $env:Path
& 'c:\Users\wys\.trae-cn\binaries\node\versions\24.16.0\node.exe' ./node_modules/tsx/dist/cli.mjs server/src/index.ts 2>&1
