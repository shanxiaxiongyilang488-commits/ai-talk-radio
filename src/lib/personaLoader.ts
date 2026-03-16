import fs from "fs"
import path from "path"
import yaml from "yaml"

export function loadPersona(name:string){

 const filePath = path.join(
  process.cwd(),
  "src/lib/personas",
  `${name}.yaml`
 )

 const file = fs.readFileSync(filePath,"utf8")

 return yaml.parse(file)

}