import { readFileSync, writeFileSync } from "node:fs"
import { fetchJlcStock } from "../product/supplier-stock"
const circuit=JSON.parse(readFileSync(process.argv[2]??"manufacturing/design.circuit.json","utf8"))
const skus=[...new Set(circuit.flatMap((e)=>e.type==="source_component" ? e.supplier_part_numbers?.jlcpcb??[] : []))].sort()
const records = {}
for(const sku of skus){
  try {
    records[sku]=await fetchJlcStock(sku)
  } catch(error) {
    if(!String(error).includes("429"))throw error
    console.log(sku,"supplier rate limit; retrying after 60 seconds")
    await new Promise(resolve=>setTimeout(resolve,60000))
    records[sku]=await fetchJlcStock(sku)
  }
  console.log(sku,records[sku].stock,"supplier warehouse units")
  await new Promise(resolve=>setTimeout(resolve,2200))
}
writeFileSync("docs/parts/stock-snapshot.json",JSON.stringify(records,null,2)+"\n")
console.log("Verified",skus.length,"supplier SKUs; inventory may change before ordering.")
