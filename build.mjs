import {cpSync, mkdirSync} from "node:fs"
mkdirSync("dist",{recursive:true})
for (const name of ["index.html","game.js","reader.js","data.js","match.js","style.css","art"]) cpSync(name,"dist/"+name,{recursive:true})
console.log("Готово. Для публикации используйте dist.")
